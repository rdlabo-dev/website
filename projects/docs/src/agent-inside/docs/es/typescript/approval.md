---
title: "Aprobación (TypeScript)"
sourceRevision: 12f7ba54aca4fa7197031e2bc9c63d6ceda4d50cfe86ee1843c034652a495f6e
---

Si alguien pregunta «¿Cuánto costaría para cuatro?», el agente no debería cambiar la reserva a cuatro personas.

¿Y si pide expresamente «Cambia mi reserva a cuatro personas»?

Si el total se duplica de 100 a 200 dólares, quizá quiera ver el precio nuevo antes de decidir.

Agent Inside puede detenerse antes de ejecutar una herramienta y pedir aprobación al usuario.

> ¿Cambiar la reserva B42 de esta noche?
> - Comensales 2 → 4
> - Total $100 → $200
>
> Aprobar o rechazar

Cuando el usuario aprueba la propuesta, Agent Inside verifica otra vez el precio. Si ha subido de 200 a 220 dólares, el SDK devuelve otra propuesta para su aprobación. La reserva sigue siendo para dos hasta que el usuario acepte el nuevo total.

Esta guía muestra cómo solicitar aprobación para cambiar el número de comensales y reanudar la operación en las condiciones aprobadas.

[Prueba un cambio de precio y una segunda aprobación sin clave de API](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)

## Pedir aprobación antes de ejecutar una herramienta

Añade una función de retorno `preview` a la herramienta para solicitar aprobación antes de actualizar la reserva.

La herramienta separa la elaboración de la propuesta de la aplicación del cambio aprobado.

| Paso | Finalidad | Cambiar la reserva de dos a cuatro personas |
| --- | --- | --- |
| `preview` | Preparar una propuesta para el usuario | Mostrar que el total subiría de 100 a 200 dólares sin modificar la reserva para dos |
| `execute` | Aplicar el cambio aprobado | Comprobar que las condiciones aprobadas siguen vigentes y cambiar la reserva a cuatro personas |

### Previsualizar el cambio

La reserva B42 es para dos personas a 50 dólares cada una. Tu aplicación identifica la reserva y comprueba los permisos del usuario. Pasa ambos datos en los campos `booking` y `permission` de `Context`.

```ts id=approval-booking
const booking = { id: 'B42', guests: 2, total: 100, price: 50 }

type Context = {
  booking: typeof booking
  permission: 'none' | 'readonly' | 'readwrite'
}
```

<!-- text=approval-quote -->
Primero, define `quote()` para calcular el nuevo total. Devuelve un objeto con tres propiedades.

<!-- text=approval-fields -->
| Propiedad | Finalidad |
| --- | --- |
| `summary` | Descripción breve de la propuesta para el diálogo de confirmación |
| `changes` | Número de comensales y precio antes y después del cambio propuesto |
| `revision` | Cadena que combina el ID de reserva con las cantidades y los totales anteriores y nuevos. El ID distingue reservas con igual número de personas y precio |

```ts id=approval-quote
function quote(booking: Context['booking'], guests: number) {
  const total = guests * booking.price
  return {
    revision: JSON.stringify([booking.id, booking.guests, booking.total, guests, total]),
    summary: `Change booking ${booking.id} for tonight?`,
    changes: {
      guests: { before: booking.guests, after: guests },
      total: { before: booking.total, after: total },
    },
  }
}
```

Comprueba el presupuesto para cuatro.

```ts id=approval-inspect-quote
console.log(quote(booking, 4))
```

```json id=approval-quote-result
{
  "revision": "[\"B42\",2,100,4,200]",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

<!-- text=approval-dialog -->
El diálogo inicial toma la pregunta de la propiedad `summary` y las cantidades y totales de `changes`.

### Aplicar el cambio aprobado

Define `updateBooking` para cambiar el número de comensales. Cuando proporciones la función de retorno `preview`, fija también un `id` estable para identificar la herramienta.

```ts id=approval-update-booking
import { tool, type ToolContext, VersionConflictError } from '@agent-inside/core'
import { z } from 'zod'

export const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the guest count on a booking',
  enabled: (context: Context) => context.permission === 'readwrite',
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview: ({ guests }, { context }: ToolContext<Context>) => quote(context.booking, guests),
  execute({ guests }, { context, revision, actionId }) {
    if (!revision || !actionId || context.permission !== 'readwrite') {
      throw new Error('Approval and write access required')
    }
    const { booking } = context
    const current = quote(booking, guests)
    if (revision !== current.revision) {
      throw new VersionConflictError()
    }
    booking.guests = guests
    booking.total = current.changes.total.after
    return { status: 'completed' as const, text: `Guest count updated to ${guests}. The total is $${booking.total}.` }
  },
})
```

Si el restaurante no tiene mesa para cuatro, lanza un error de la aplicación en `preview`. Tanto las llamadas directas como `agent.run()` propagan el error. HTTP y MCP ocultan los detalles de la excepción. Si falla la comprobación inicial, no se guarda ninguna propuesta. Si falla durante la aprobación, la reserva no cambia y la propuesta original queda pendiente.

Al aprobar el usuario, el SDK vuelve a llamar a `preview` y compara `revision` con el valor de la propuesta original. El precio podría cambiar justo después, así que `execute` vuelve a llamar a `quote()` inmediatamente antes de guardar.

| Cuándo comprobar | Qué pasa si las condiciones cambian |
| --- | --- |
| En `preview` al aprobar | El SDK devuelve otra propuesta con estado `pending`. Vuelve a pedir aprobación |
| En `execute` justo antes de guardar | La aplicación detiene la actualización y señala `VersionConflictError`. El SDK devuelve `not_executed` al solicitante |

Comprueba la disponibilidad y el precio en la misma operación atómica que la escritura, incluso con `preview: false`. Señala `VersionConflictError` solo si sabes que no se realizó la escritura. Una llamada directa de ejecución inmediata con `preview: false` propaga la excepción a la aplicación. Si la escritura pudo completarse, comprueba la operación original antes de reintentarlo.

## Probar qué ocurre cuando cambia el precio

<!-- text=approval-test -->
Usa aserciones para comprobar que la reserva se mantiene hasta que el usuario apruebe el nuevo precio.

### Comprobar permisos de escritura

Llama a `updateBooking` directamente como usuario con acceso de solo lectura.

```ts id=approval-test-permissions
import assert from 'node:assert/strict'
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const reader: Context = { booking, permission: 'readonly' }
await assert.rejects(updateBooking({ guests: 4 }, { context: reader, storage }), /Access denied/)
assert.equal(booking.guests, 2)
```

Con el permiso `readonly`, la llamada genera `Error: Access denied`. No crea ninguna propuesta ni modifica la reserva.

### Volver a preguntar si cambia el precio

Ahora llama a `updateBooking` para cuatro personas con permiso de escritura. El estado `pending` indica que la herramienta espera la decisión del usuario. La reserva sigue siendo para dos.

```ts id=approval-propose
const context: Context = { booking, permission: 'readwrite' }
const initial = await updateBooking({ guests: 4 }, { context, storage })
assert.equal(initial.status, 'pending')
console.log(initial.changes) // Total $100 → $200

assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

Supón que el precio por persona sube de 50 a 55 dólares mientras el usuario lee la propuesta de 200 dólares. Simula que pulsa Aprobar pasando el `actionId` de la propuesta en pantalla.

```ts id=approval-reprice
booking.price = 55
const revised = await updateBooking({
  actionId: initial.actionId, action: 'approve', context, storage,
})
assert.equal(revised.status, 'pending')
assert.notEqual(revised.actionId, initial.actionId)
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
console.log(revised.changes) // Total $100 → $220
```

El estado vuelve a ser `pending`. La nueva propuesta tiene otro ID y la reserva original sigue intacta.

### Aprobar o rechazar

Muestra el nuevo precio. Si el usuario lo aprueba, pasa ahora `revised.actionId`.

```ts id=approval-approve
const result = await updateBooking({
  actionId: revised.actionId, action: 'approve', context, storage,
})
assert.equal(result.status, 'executed')
assert.equal(booking.guests, 4)
assert.equal(booking.total, 220)
```

Para probar el rechazo, sustituye el último paso de aprobación por este código y vuelve a ejecutar el ejemplo desde el principio.

```ts id=approval-reject
const result = await updateBooking({
  actionId: revised.actionId, action: 'reject', context, storage,
})
assert.equal(result.status, 'rejected')
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

Compara el total propuesto con el real en cada paso. Las dos últimas filas muestran los dos resultados posibles para la propuesta de 220 dólares.

| Acción del usuario | Estado | Comensales reservados | Total de la reserva | Total propuesto |
| --- | --- | ---: | ---: | ---: |
| Antes del cambio | — | 2 | $100 | — |
| Pedir un cambio a cuatro personas | `pending` | 2 | $100 | $200 |
| Aprobar la propuesta de $200 tras la subida | `pending` | 2 | $100 | $220 |
| Aprobar la propuesta de $220 | `executed` | 4 | $220 | — |
| Rechazar la propuesta de $220 | `rejected` | 2 | $100 | — |

## Solicitar aprobación en tu aplicación

Puedes usar la misma herramienta `updateBooking` que llamaste directamente en un [formulario existente](#request-approval-in-a-form), un [chat con IA](#request-approval-in-chat) o un [servidor MCP](#request-approval-over-mcp).

La herramienta ya calcula el nuevo precio y verifica las condiciones aprobadas. Cada interfaz necesita mostrar la propuesta y devolver la decisión a la herramienta.

Prueba cada ejemplo por separado partiendo de la [definición de `updateBooking`](#ask-for-approval-before-running-a-tool). Tras probar el cambio de precio, restablece la reserva para dos a 50 dólares por persona, 100 en total.

### Crear un diálogo de confirmación

Si el estado es `pending`, identifica la reserva en pantalla y usa `summary` y `changes` para mostrar el diálogo inicial. Muestra las `warnings` que haya y convierte `expiresAt` a fecha y hora para indicar cuándo caduca la propuesta.

El diálogo y la herramienta usan valores distintos para identificar la propuesta y comprobar sus condiciones.

| Campo | Dónde definirlo o encontrarlo | Qué identifica |
| --- | --- | --- |
| `id` | Definición de la herramienta con `tool()` | La herramienta, aquí `booking.update` |
| `toolId` | Resultado pendiente | Herramienta que creó la propuesta |
| `threadId` | Resultado | Secuencia de operaciones desde la petición inicial hasta su finalización |
| `actionId` | Resultado pendiente | Propuesta concreta mostrada al usuario |
| `revision` | Lo devuelve `preview` y se pasa a `execute` | Reserva y condiciones que se pide aprobar |

Incluso en el mismo hilo, una propuesta de sustitución recibe un `actionId` nuevo. El resultado pendiente enviado a la interfaz omite `revision`.

Comprueba el acceso del usuario autenticado a la reserva en cada lectura y escritura. Antes de abrir el diálogo, guarda los ID del hilo y de la propuesta mostrada en la sesión del usuario. Si cierra el diálogo sin decidir, la propuesta sigue pendiente.

Si el flujo abarca varias solicitudes, usa [almacenamiento persistente](storage.md#choose-a-storage-format). Reconstruye `context` en cada solicitud a partir de los permisos actuales del usuario autenticado y la reserva de destino.

### Solicitar aprobación en un formulario

Cuando el usuario pulse Revisar cambios, lee el número de comensales del formulario en `guests` y pásalo a `updateBooking`. Construye los argumentos de aprobación o rechazo en el servidor. Nunca reenvíes la salida del modelo ni el cuerpo de una solicitud sin procesar directamente a `updateBooking`.

```ts id=approval-form-offer
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const guests = 4

let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) {
  throw new Error('Missing thread ID')
}
```

Al enviar el formulario, recupera la propuesta `offer` de la sesión del usuario. Guarda el ID mostrado en `submittedActionId` y la decisión en el booleano `approved`. Si la herramienta devuelve otra propuesta pendiente, sustituye la propuesta y su ID en la sesión antes de actualizar el diálogo.

```ts id=approval-form-decision
if (offer.status === 'pending') {
  if (submittedActionId !== offer.actionId || typeof approved !== 'boolean') {
    throw new Error('Review the current proposal')
  }
  const decision = await updateBooking({
    actionId: offer.actionId, action: approved ? 'approve' : 'reject', context, storage,
  })
  if (decision.status === 'pending') {
    offer = decision
  }
  console.log(decision.status)
}
```

### Solicitar aprobación en el chat

Registra `updateBooking` en el agente de chat. Si la herramienta tiene una función de retorno `preview`, `createAgent()` requiere una `version`.

Aquí `booking-v1` identifica el contrato de la herramienta. Al aprobar, el SDK comprueba que coincida con el contrato usado para crear la propuesta. La versión del hilo aumenta con cada guardado, mientras que `revision` refleja las condiciones del presupuesto.

```ts id=approval-chat-agent
import { createAgent, memoryStorage } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { updateBooking },
  version: 'booking-v1',
})
const chatResult = await agent.run('Change my booking to four guests.', { context, storage })
```

Para [recuperar la primera respuesta si se pierde](storage.md#recover-a-missing-first-reply), guarda un UUID antes de enviar la pregunta y pásalo como `newThreadId`. Restaura el hilo con el mismo ID antes de enviar otra solicitud. Para las escrituras inmediatas mediante un agente o MCP, el SDK proporciona `actionId` sin `revision`. Usa ese ID para buscar el comprobante si el resultado es incierto. Las llamadas directas de ejecución inmediata requieren un ID de solicitud propio de la aplicación. Un hilo puede contener varias operaciones.

Muestra la propuesta solo al usuario que puede decidir. Para preguntas como «¿Cuánto costaría para cuatro?», registra una herramienta de solo lectura independiente que comparta la lógica de precios de `updateBooking`.

Mientras el estado sea `pending`, `decide()` llama a una función de la aplicación, `confirmBookingChange()`, para abrir el diálogo. Haz que devuelva `true` al aprobar, `false` al rechazar o `undefined` si el usuario cierra el diálogo sin decidir.

```ts id=approval-chat-decide
import type { Result } from '@agent-inside/core'

type Pending = Extract<Result, { status: 'pending' }>

async function decide(
  result: Result,
  confirmBookingChange: (offer: Pending) => Promise<boolean | undefined>,
) {
  while (result.status === 'pending') {
    const approved = await confirmBookingChange(result)
    if (typeof approved !== 'boolean') {
      break
    }
    result = await agent.run({
      actionId: result.actionId,
      action: approved ? 'approve' : 'reject',
      context,
      storage,
    })
  }
  return result
}
```

Pasa el resultado de `agent.run()` y tu función de retorno `confirmBookingChange()` a `decide()`.

```ts id=approval-chat-result
const chatDecision = await decide(chatResult, confirmBookingChange)
if (chatDecision.status === 'executed') {
  console.log('Booking updated.')
}
```

Si la herramienta vuelve a devolver `pending`, la siguiente iteración muestra la nueva propuesta. Cerrar el diálogo termina el bucle sin enviar ninguna decisión.

Este ejemplo espera la decisión en el mismo proceso. Si llega en otra solicitud, pasa a `agent.run()` un `context` nuevo con los permisos actuales del usuario.

### Solicitar aprobación mediante MCP

Un servidor MCP solo pide una decisión por llamada a la herramienta. Si cambia el precio, cada interfaz gestiona la nueva propuesta de manera distinta.

| Interfaz | Qué ocurre cuando cambia el precio |
| --- | --- |
| Formulario | Actualiza el diálogo con la nueva propuesta de `updateBooking` |
| Chat | `decide()` reabre el diálogo con la nueva propuesta de `agent.run()` |
| MCP | El cliente recibe un error de herramienta. El anfitrión recupera la propuesta nueva del hilo original y la muestra al usuario |

Para registrar `updateBooking` en un servidor MCP, proporciona dos funciones de tu aplicación.

- `storageFor` devuelve almacenamiento limitado al usuario autenticado y la reserva de destino.
- `approve` muestra la propuesta a ese usuario y devuelve `true` si aprueba o `false` si rechaza. Si cierra el diálogo, lanza una excepción para interrumpir la decisión. El cliente MCP recibe un error de herramienta y la propuesta sigue pendiente.

```ts id=approval-mcp-server
import { createMcpServer } from '@agent-inside/mcp'
import type { Result, ThreadStorage } from '@agent-inside/core'

type BookingOffer = Extract<Result, { status: 'pending' }> & {
  threadId: string
  context: Context
}

const version = 'booking-v1'

function createBookingServer(
  storageFor: (context: Context) => ThreadStorage,
  approve: (offer: BookingOffer) => Promise<boolean>,
) {
  return createMcpServer({
    name: 'restaurant',
    version,
    tools: { updateBooking },
    storage: storageFor,
    approve,
  })
}
```

<!-- text=approval-server -->
Pasa ambas funciones a `createBookingServer()`. En cada solicitud, verifica los permisos del usuario y la reserva y pásalos en `context` a `server.handle()`.

El anfitrión debe recoger la decisión en una interfaz que solo pueda usar el usuario autorizado. Los argumentos de la herramienta o las afirmaciones del cliente MCP no bastan para demostrar la aprobación. Antes de abrir el diálogo, registra los ID de herramienta, hilo y propuesta y la versión del servidor para ese usuario y reserva.

#### Volver a pedir aprobación si cambian las condiciones

Cuando una subida de precio genera un error de herramienta, la propuesta nueva ya está en el hilo original. El anfitrión debe llamar a `updateBooking.restore()` para recuperarla. No reenvíes `tools/call`.

Pasa a la función siguiente el ID del hilo guardado, un `context` actualizado tras verificar de nuevo al usuario y la reserva, el selector de almacenamiento `storageFor` y la función de retorno `confirmOffer`. Haz que `confirmOffer` muestre la última propuesta y devuelva `true` al aprobar, `false` al rechazar o `undefined` al cerrar el diálogo. Usa la `version` del servidor original para la recuperación y la decisión.

```ts id=approval-mcp-review
async function reviewBooking(
  threadId: string,
  context: Context,
  storageFor: (context: Context) => ThreadStorage,
  confirmOffer: (offer: BookingOffer) => Promise<boolean | undefined>,
) {
  const access = { context, storage: storageFor(context), version }
  const result = await updateBooking.restore(threadId, access)
  if (result?.status !== 'pending') {
    return result
  }

  const approved = await confirmOffer({ ...result, threadId, context })
  if (typeof approved !== 'boolean') {
    return result
  }
  return updateBooking({
    ...access,
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
  })
}
```

Haz que `confirmOffer` registre el nuevo ID de propuesta antes de mostrarla. Si el usuario cierra el diálogo, sal sin enviar la decisión. Si una decisión produce otra respuesta `pending`, pide al usuario que revise las últimas condiciones. Si no puedes confirmar el resultado, [verifica la operación original](#recover-when-no-response-arrives-after-approval).

## Gestionar propuestas pendientes

Retoma el [ejemplo del formulario](#request-approval-in-a-form) justo después de mostrar la propuesta para cuatro personas.

### Permitir editar una propuesta

Supón que el usuario decide cambiar a tres personas. Guarda la nueva cantidad en `editedGuests`, rechaza la propuesta para cuatro y crea otra para tres.

```ts id=approval-edit
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') {
    throw new Error('Restore the original thread')
  }
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) {
    throw new Error('Missing thread ID')
  }
}
```

Al tener la nueva propuesta, sustituye los ID de hilo y propuesta de la sesión y muestra el total para tres. Si dudas de que se haya procesado el rechazo original, consulta el hilo original antes de enviar otra solicitud.

### Restaurar una propuesta pendiente

Si el usuario recarga la página antes de decidir, pasa el ID del hilo de la sesión a `updateBooking.restore()`. Comprueba que siga teniendo permiso para modificar la reserva y usa el almacenamiento de esa reserva.

```ts id=approval-restore
const pendingOffer = await updateBooking.restore(threadId, { context, storage })
if (pendingOffer?.status === 'pending') {
  console.log(pendingOffer.summary, pendingOffer.changes)
}
```

Si el estado es `pending`, vuelve a abrir el diálogo con el ID de la propuesta recuperada.

### Establecer el plazo de aprobación

Para limitar la validez del presupuesto a cinco minutos, configura `approvalTimeoutMs` al [crear la propuesta](#request-approval-in-a-form).

```diff id=approval-timeout
- let offer = await updateBooking({ guests }, { context, storage })
+ let offer = await updateBooking({ guests }, { context, storage, approvalTimeoutMs: 5 * 60 * 1000 })
```

El plazo predeterminado de aprobación es de 15 minutos.

## Guardar cambios en un servicio de reservas

Hasta ahora la herramienta actualizaba el número de comensales y el total directamente en `booking`. En un servicio real, otro cliente podría reservar la última mesa o un empleado podría modificar el precio mientras el usuario revisa la propuesta.

### Comprobar permisos y condiciones

Aunque el usuario apruebe una reserva para cuatro por 220 dólares, al guardarla quizá solo queden dos plazas. Vuelve a verificar la disponibilidad y el precio de `preview` justo antes de actualizar la base de datos.

Incluye todas las condiciones que puedan influir en la aprobación en la `revision` devuelta por `quote()`. Además del ID de reserva, las cantidades y los precios, pueden incluir disponibilidad y comisiones. En `execute`, bloquea las filas de la reserva, la disponibilidad y los precios y verifica permisos de escritura y condiciones actuales en la misma transacción.

Si ya no hay mesa para cuatro, conserva la reserva y señala `VersionConflictError`. La aplicación recibe `not_executed` e informa al usuario de que no hubo cambios.

Para una petición condicional como «Cancela solo si me devuelven todo», comprueba la condición al preparar la propuesta y justo antes de guardar.

### Evitar escrituras duplicadas

Aunque se pulse Aprobar dos veces, cada propuesta debe actualizar la reserva como máximo una vez. El SDK [comprueba la versión del hilo](storage.md#prevent-conflicting-updates) para que solo una solicitud ejecute `execute`.

El servicio de reservas también debe limitar cada propuesta a una actualización. En PostgreSQL, por ejemplo, añade una restricción de unicidad al par de columnas `scope_id` (ámbito de autorización) y `action_id` (ID de la propuesta). Inserta el par al iniciar la transacción que actualiza la reserva.

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

La primera inserción devuelve el ID de propuesta y permite continuar. Si el par ya existe, la inserción no devuelve filas. Comprueba el resultado original y termina sin volver a actualizar la reserva.

### Guardar un comprobante

El servicio de reservas registra qué propuesta provocó un cambio, qué reserva se vio afectada y qué cambió. Este registro del resultado es el comprobante.

<!-- text=approval-receipt -->
En el objeto que devuelve `execute`, asigna a `text` el mensaje de confirmación y a `status` el valor `completed`. Incluye ambas propiedades en el esquema de salida. No incluyas datos privados en la confirmación.

Para los cambios que se registran en un hilo, limita `text` a 4096 bytes en UTF-8 (4 KiB). Si el texto está en blanco o supera ese límite, el SDK sustituye la confirmación completa por «Action completed.» tanto en la respuesta como en el hilo guardado. Esto no revierte la escritura ya realizada.

Aquí, registra el cambio de dos a cuatro personas y el total final de 220 dólares en la fila recién insertada. Confirma juntos la actualización y el comprobante. Si algo falla, la transacción puede revertir ambas escrituras, incluido el ID de propuesta.

| Almacenamiento | Contenido |
| --- | --- |
| Almacenamiento del SDK mediante `ThreadStorage` | Historial, propuestas pendientes, estado de ejecución del agente y resultados |
| Base de datos de reservas | Cantidad y precio confirmados y comprobante de cada ID de propuesta |

El SDK [guarda el hilo](storage.md#save-even-when-there-are-no-new-messages) en una transacción distinta de la que usa el servicio para guardar la reserva y el comprobante.

## Recuperar la operación si no llega respuesta tras aprobar

Supón que la conexión se corta justo después de pulsar Aprobar. Aunque no veas confirmación, la reserva podría haber cambiado.

En un formulario, comprueba la operación original con el ID del hilo guardado antes de abrir el diálogo. Hazlo antes de reenviar cambios.

```ts id=approval-recover
const saved = await updateBooking.restore(threadId, { context, storage })
console.log(saved?.status)
```

En el chat, usa [`agent.restore()`](agent.md#retrieve-a-conversation). Para MCP, [incluye la versión original del servidor](#request-approval-again-when-the-terms-change) al llamar a `updateBooking.restore()`.

| Estado recuperado | Significado |
| --- | --- |
| `pending` | La última propuesta espera la decisión del usuario |
| `executed` | Se confirmó el cambio de reserva |
| `rejected` | El usuario rechazó la propuesta |
| `not_executed` | Se confirmó que la reserva no cambió |
| `outcome_unknown` | Se desconoce si la reserva cambió |

<!-- text=approval-expiry -->
Tras caducar la propuesta, `updateBooking.restore()` puede devolver `null`. Si el resultado no está claro, [comprueba la operación original](#check-an-operation-with-an-unknown-outcome).

### Mostrar un cambio confirmado

Verifica que el ID recuperado coincida con el enviado. Muestra la cantidad y el precio confirmados en el comprobante del servicio de reservas. Si no puedes leer la reserva actual, reintenta solo la lectura.

### Comprobar una operación de resultado desconocido

Si el servidor se detiene justo después de que el servicio confirme el cambio, el SDK podría no guardar el resultado. El hilo solo registra el inicio de la ejecución y al restaurarlo se obtiene `outcome_unknown`.

Compara el valor de `actionId` recuperado con el ID de la propuesta que guardaste antes de abrir el cuadro de diálogo. Usa ese ID para buscar el comprobante en el servicio de reservas. Si todavía no aparece, es posible que la operación siga en curso. Espera a poder [verificar el resultado original](../reference/errors.md#when-the-outcome-is-unknown) antes de volver a enviar el cambio.

## Resumen

<!-- text=approval-summary -->
Con `preview` y `execute` definidos en `updateBooking`, los formularios, el chat con IA y MCP comparten la lógica de precios y verifican las mismas condiciones aprobadas.

El [almacenamiento](storage.md) conserva la propuesta y el estado de ejecución. Incluso tras cerrar la aplicación, los usuarios pueden volver para revisar las últimas condiciones y decidir antes de que caduque la propuesta.

En un servicio de reservas, comprueba las condiciones aprobadas justo antes de guardar y permite una sola actualización por ID de propuesta. Si se pierde la respuesta, usa ese ID para buscar el comprobante antes de decidir cómo continuar.

- [Campos de vista previa y parámetros de aprobación](../reference/typescript-approval.md)
