---
title: "TypeScript Vista previa y aprobación"
sourceRevision: 41c26a61889ef64f6c2281595457984d780ec4f3888c6916db2fc5f81afeae92
---

Usa un hilo para que el SDK espere la aprobación y vuelva a comprobar la oferta. Un formulario puede llamar a la misma acción que registras para el chat y MCP.

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview: false` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

Para obtener [diagnósticos](../guides/context.md#observing-calls), pasa `logger` en cada llamada directa a la acción, incluidas la aprobación, el rechazo y `restore`. El SDK no lo guarda con la oferta.

## Definir una acción

Esta reserva admite de uno a cuatro comensales. Aquí `context` es tu servicio de reservas con autenticación (`Booking`). `quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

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

const update = tool({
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

const bookingTools = { update }
```

El ID de herramienta `booking.update` permanece fijo. Cada oferta del hilo recibe su propio `actionId` y lleva la `revision` aprobada.

Este manejador requiere una revisión aprobada. Un manejador que admita ejecución inmediata debe contemplar la ausencia de ambos campos.

Al confirmar la escritura, `change` debe comprobar el acceso, el número de comensales y la revisión aprobada, y guardar como máximo una vez por ID de acción, todo en una operación atómica.

## Almacenamiento de hilos

Usa almacenamiento persistente para la aprobación. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al propietario autenticado y a la reserva. Estos métodos de ejemplo guardan instantáneas como texto JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

El SDK pasa una cadena opaca a `save`. Devuelve `undefined` desde `load` para un hilo nuevo. Mantén un bloqueo exclusivo por hilo que abarque todos los procesos de trabajo. Cada escritura debe confirmarse antes de devolver el control, incluido el registro del derecho a ejecutar la operación antes de que se inicie la acción. Una única transacción que abarcara todo el bloqueo retrasaría esa confirmación.

Establece `version` para identificar el contrato almacenado. Cambia su valor cuando cambie el significado de las operaciones guardadas.

## Llamar a una acción como función

Devuelve la decisión a la misma función con contexto autenticado actualizado y almacenamiento limitado al mismo cliente.

```ts
let result = await update({ guests: 4 }, { context, storage })
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = approved
    ? await update({ approve: result.actionId, context, storage })
    : await update({ reject: result.actionId, context, storage })
}
```

Si cambia el precio, muestra las condiciones nuevas y pide otra decisión. La función usa su ID de herramienta como versión predeterminada del contrato. Si estableces `version`, pasa el mismo valor al revisar, al decidir y al llamar a `update.restore`.

## Solicitar aprobación desde un formulario

Al pulsar **Revisar**, pasa solo los campos de negocio editados. Crea las opciones de decisión en el anfitrión autenticado tras una elección explícita. Nunca reenvíes el cuerpo de la solicitud ni la salida del modelo como opciones. El ID de acción identifica una oferta y no concede permisos.

```ts
let offer = await update({ guests: form.values().guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Guarda el ID del hilo y el ID de acción mostrado en la sesión autorizada. Para las decisiones, usa la [función anterior](#call-an-action-as-a-function). El manejador de chat integrado acepta solicitudes de chat. Un formulario puede usar su propia ruta sin modelo.

### Establecer el plazo de aprobación

Por defecto, las ofertas caducan a los **15 minutos**. Para un plazo de cinco minutos, pasa `approvalTimeoutMs: 5 * 60 * 1000`
junto con `context` en `update`, `agent.run` o las opciones de `handle` del anfitrión. Usa un número entero positivo de milisegundos.
Fija el plazo en la propuesta. La decisión no puede modificarlo.
El plazo comienza al emitir la oferta. Recuperarla mantiene la fecha límite. Si cambian las condiciones, la nueva oferta tiene
la misma duración y requiere una nueva decisión. La siguiente ejecución usa el plazo predeterminado salvo que vuelvas a configurarlo.

### Editar una oferta

Para descartar una oferta y revisar los cambios, rechaza primero el ID de acción mostrado. Un mensaje de chat por sí solo deja la oferta pendiente. Usa contexto actualizado en cada operación. El SDK captura los argumentos editados al empezar el procesamiento.

```ts
if (offer.status === 'pending') {
  const discarded = await update({ reject: offer.actionId, context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await update({ guests: form.values().guests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Si falla el rechazo o no queda claro el resultado, detente y restaura el hilo original. Tras hacer una propuesta nueva, sustituye el ID de hilo guardado en la sesión autorizada y [pide una nueva decisión](#confirm-or-decline).

<a id="from-a-question-to-a-confirmed-change"></a>

## Solicitar aprobación desde el chat

Para «¿Cuánto costaría para cuatro?», registra una [consulta de precio](../../test/booking.ts) junto con la acción. El modelo puede solicitar el precio sin crear una oferta. Solo quien decide ve la vista previa para la aprobación.

Usa el modelo configurado y el contexto autorizado de la reserva.
```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, version: 'booking-v1' })
const offer = await agent.run('Change my booking to four.', { context, storage })
```

## Solicitar aprobación mediante MCP

[Recoge la decisión en el anfitrión autenticado](mcp.md#approve-a-change-in-the-host). Reutiliza las herramientas, el almacenamiento y la versión del contrato. Guarda los ID del hilo y de la acción antes de preguntar al cliente para que la aplicación pueda recuperar una oferta modificada o una respuesta perdida.

## Confirmar o rechazar

Para un formulario, sustituye `agent.run` por `update` en el ejemplo siguiente. En el chat, `confirmInApp` representa tu interfaz. Muestra el objeto del cambio, los cambios, las advertencias y la caducidad. Espera un sí o un no explícito para cada oferta. Reconstruye el contexto autenticado en cada solicitud. Conserva el `actionId` mostrado junto con el ID del hilo para la [recuperación](../guides/recovery.md).

```ts
let result = offer
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = await agent.run(approved ? { approve: result.actionId, context, storage } : { reject: result.actionId, context, storage })
}
```

Si cambia el precio, la siguiente vista previa tendrá otro ID de acción. Nunca reutilices la decisión anterior. Solo `result.status === 'executed'` confirma que se guardó el cambio.

## Recuperar una escritura de resultado incierto

Tras una desconexión, vuelve a verificar al cliente y la reserva y usa contexto actualizado. Usa `update.restore` para formularios o `agent.restore` para el chat. Restaura el hilo guardado antes de plantearte un nuevo intento.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Si queda una vista previa pendiente, usa el mismo bucle de decisión con el resultado recuperado. Ante `outcome_unknown`, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio.

## Separar el aviso de operación del chat

Muestra que la operación se completó solo para `executed`. Si falla la actualización del registro, reintenta solo la lectura.

```ts
if (result.status === 'executed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Preparar un cambio en un formulario existente

El usuario puede editar el valor sugerido antes de solicitar una vista previa. Un modelo sin herramientas rellena el formulario. El formulario llama directamente a la función con los valores editados.

Reutiliza el esquema de entrada solo si la validación conserva los valores editables. En caso contrario, usa un esquema de formulario sencillo y aplica la transformación una sola vez al proponer la acción.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.ts) · [Almacenamiento en SQLite](../../test/worker.mjs) · [Aprobación por formulario](../../test/direct.mjs) · [Flujos de la aplicación](../../test/app-journeys.mjs)
