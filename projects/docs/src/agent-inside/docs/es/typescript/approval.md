---
title: "TypeScript Vista previa y aprobación"
sourceRevision: 3cb4edf86464c85287868f2c26024ea79f2178613313284af9a01e3513868a9e
---

Usa un hilo para que el SDK espere la aprobación y vuelva a comprobar la oferta. Un formulario puede llamar a la misma acción que registras para el chat y MCP.

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview: false` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

Para obtener [diagnósticos](../guides/context.md#observing-calls), pasa `logger` en cada llamada directa a la acción, incluidas la aprobación, el rechazo y `restore`. El SDK no lo guarda con la oferta.

[Ejecuta el ejemplo completo de reserva](../../examples/typescript/booking.mts) con `node booking.mts` después de la [configuración inicial](README.md). Escribe `Approve` o `Reject` para ver el número de escrituras. El ejemplo conserva en memoria la reserva de un cliente durante una sola sesión secuencial.

## Definir una acción

Devuelve estos campos desde la vista previa. La oferta serializada no debe superar los 16 KiB.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `revision` | string | Sí | — | Versión privada no vacía que cubre todas las condiciones importantes. Vuelve a verificarla al confirmar la escritura. |
| `summary` | string | Sí | — | Descripción del cambio propuesto que no esté en blanco. |
| `changes` | Objeto | Sí | — | Campos públicos no vacíos que muestran los efectos. |
| `warnings` | Lista de cadenas | No | Ninguno | Muestra cada advertencia antes de pedir una decisión. |

En `booking.ts`, envuelve el servicio `Booking` de tu aplicación con la función `tool` del SDK. Esta reserva admite de uno a cuatro comensales. Tu aplicación pasa el servicio autenticado como `context`. `context.quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```ts
import { tool, type ToolContext } from '@agent-inside/core'
import { z } from 'zod'
import type { Booking } from './booking-service'

export const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    if (!actionId) throw new Error('Approval required')
    return context.change(guests, revision, actionId)
  },
})
```

En este ejemplo defines `updateBooking`. El SDK añade `updateBooking.restore()` para leer una oferta o un comprobante guardado. El ID de herramienta `booking.update` permanece fijo. Conserva los nombres de registro al reabrir hilos guardados. Cada oferta del hilo recibe su propio `actionId` y lleva la `revision` aprobada.

Este manejador requiere una revisión aprobada. Un manejador que admita ejecución inmediata debe contemplar la ausencia de ambos campos.

Al confirmar la escritura, `context.change` debe comprobar el acceso, el número de comensales y la revisión aprobada, y guardar como máximo una vez por ID de acción, todo en una operación atómica.

## Almacenamiento de hilos

| Método | Retorno | Responsabilidad |
| --- | --- | --- |
| `withLock(id, work)` | Promesa del resultado del trabajo | Serializa las tareas de este hilo entre los procesos de trabajo. |
| `load(id)` | Promesa de una cadena o `undefined` | Lee la instantánea guardada o indica que el hilo es nuevo. |
| `save(id, data)` | `Promise<void>` | Confirma la cadena de la instantánea antes de devolver el control. |

Usa almacenamiento persistente para la aprobación. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al propietario autenticado y a la reserva. Estos métodos de ejemplo guardan instantáneas como texto JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'
import { db } from './database'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Confirma la reserva de ejecución antes de ejecutar la acción. Una sola transacción durante todo el bloqueo retrasaría esa confirmación.

Establece `version` para identificar el contrato almacenado. Cambia su valor cuando cambie el significado de las operaciones guardadas.

## Llamar a una acción como función

Devuelve la decisión a la misma función con contexto autenticado actualizado y almacenamiento limitado al mismo cliente.

```ts
import { updateBooking } from './booking'

let result = await updateBooking({ guests: 4 }, { context, storage })
```

El siguiente paso corresponde a tu aplicación. El módulo local `booking-ui` muestra la oferta y espera la decisión del cliente. Devuelve `true` para **Aprobar**, `false` para **Rechazar** o `undefined` si el cliente cierra el diálogo. Conserva los [ID de hilo y acción](../guides/recovery.md) en la sesión autorizada. Este ejemplo usa una sola sesión. Entre solicitudes, reconstruye `context` y `storage` para cada decisión.

```ts
import { confirmBookingChange } from './booking-ui'

while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await updateBooking({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Si cambia el precio, muestra las condiciones nuevas y pide otra decisión. La función usa su ID de herramienta como versión predeterminada del contrato. Si estableces `version`, pasa el mismo valor al revisar, al decidir y al llamar a `updateBooking.restore`.

## Solicitar aprobación desde un formulario

Usa la [acción de reserva](#define-an-action) con el número de comensales del formulario (`guests`). Al pulsar **Revisar**, pasa solo los campos de negocio editados. Crea las opciones de decisión en el anfitrión autenticado tras una elección explícita. Nunca reenvíes el cuerpo de la solicitud ni la salida del modelo como opciones. El ID de acción identifica una oferta y no concede permisos.

```ts
let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Guarda el ID del hilo y el ID de acción mostrado en la sesión autorizada. Para las decisiones, usa la [función anterior](#call-an-action-as-a-function). El manejador de chat integrado acepta solicitudes de chat. Un formulario puede usar su propia ruta sin modelo.

### Establecer el plazo de aprobación

Por defecto, las ofertas caducan a los **15 minutos**. Para un plazo de cinco minutos, pasa `approvalTimeoutMs: 5 * 60 * 1000`
junto con `context` en `updateBooking`, `agent.run` o las opciones de `handle` del anfitrión. Usa un número entero positivo de milisegundos.
Fija el plazo en la propuesta. La decisión no puede modificarlo.
El plazo comienza al emitir la oferta. Recuperarla mantiene la fecha límite. Si cambian las condiciones, la nueva oferta tiene
la misma duración y requiere una nueva decisión. La siguiente ejecución usa el plazo predeterminado salvo que vuelvas a configurarlo.

### Editar una oferta

Cuando el cliente cambie la cantidad, lee `editedGuests` del formulario. Rechaza el ID de acción mostrado antes de proponer la nueva cantidad. Un mensaje de chat por sí solo deja la oferta pendiente. Usa contexto actualizado en cada operación. El SDK captura los argumentos editados al empezar el procesamiento.

```ts
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Si falla el rechazo o no queda claro el resultado, detente y restaura el hilo original. Tras una propuesta nueva, sustituye el ID de hilo guardado en la sesión autorizada y muestra la oferta nueva. [Envía la nueva decisión a la misma función](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Solicitar aprobación desde el chat

Para «¿Cuánto costaría para cuatro?», registra una [consulta de precio](../../test/booking.ts) junto con la acción. El modelo puede solicitar el precio sin crear una oferta. Solo quien decide ve la vista previa para la aprobación.

Usa el modelo configurado y el contexto autorizado de la reserva.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const initial = await agent.run('Change my booking to four.', { context, storage })
```

## Solicitar aprobación mediante MCP

[Recoge la decisión en el anfitrión autenticado](mcp.md#approve-a-change-in-the-host). Reutiliza las herramientas, el almacenamiento y la versión del contrato. Guarda los ID del hilo y de la acción antes de preguntar al cliente para que la aplicación pueda recuperar una oferta modificada o una respuesta perdida.

## Confirmar o rechazar

Continúa el [ejemplo de chat](#request-approval-from-chat) con su primer resultado, `initial`. Tu interfaz proporciona `confirmBookingChange`. Guarda el ID del hilo y el `actionId` mostrado para la [recuperación](../guides/recovery.md), muestra el objeto del cambio, los cambios, las advertencias y la caducidad y espera un sí o un no explícito. Devuelve `true` para aprobar o `false` para rechazar. Cualquier otro valor, incluido `undefined` cuando el cliente cierra el diálogo, deja la oferta pendiente.

Este ejemplo se ejecuta en una única sesión autenticada. Entre solicitudes, reconstruye el contexto del cliente y el almacenamiento delimitado para cada decisión.

```ts
import { confirmBookingChange } from './booking-ui'

let result = initial
while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await agent.run({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Si cambia el precio, la siguiente vista previa tendrá otro ID de acción. Nunca reutilices la decisión anterior. Solo `result.status === 'executed'` confirma que se guardó el cambio.

## Recuperar una escritura de resultado incierto

Tras una desconexión, vuelve a verificar al cliente y la reserva y usa contexto actualizado. Usa `updateBooking.restore` para formularios o `agent.restore` para el chat. Restaura el hilo guardado antes de plantearte un nuevo intento.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Si queda una vista previa pendiente, usa el mismo bucle de decisión con el resultado recuperado. Ante `outcome_unknown`, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio.

## Separar el aviso de operación del chat

Si `result.status` es `executed`, muestra la confirmación en tu interfaz y vuelve a cargar la reserva desde tu servicio. Si falla la actualización, reintenta solo la lectura.

## Preparar un cambio en un formulario existente

Aquí `form` es el formulario de reserva de tu aplicación. El usuario puede editar un valor sugerido antes de solicitar una vista previa. Un modelo sin herramientas rellena el formulario, que llama directamente a la función con los valores editados.

Reutiliza el esquema de entrada solo si la validación conserva los valores editables. En caso contrario, usa un esquema de formulario sencillo y aplica la transformación una sola vez al proponer la acción.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.ts) · [Almacenamiento en SQLite](../../test/worker.mjs) · [Aprobación por formulario](../../test/direct.mjs) · [Flujos de la aplicación](../../test/app-journeys.mjs)
