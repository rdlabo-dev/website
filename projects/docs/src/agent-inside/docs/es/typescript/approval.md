---
title: "Implementar la aprobación · TypeScript"
sourceRevision: fe1786671a4a9670184e673f77c5a1f6bc865fdbbc5ef20300949c888ed6870f
---

Una acción puede empezar en el chat o en un formulario. En ambos casos se genera una oferta que el usuario puede revisar antes de que la aplicación guarde nada.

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
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    revision ??= context.approval?.revision
    actionId ??= context.approval?.actionId
    if (!revision || !actionId) throw new Error('Missing approval')
    return context.change(guests, revision, actionId)
  },
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Usa la misma herramienta para el formulario, el chat y MCP. Al guardar directamente, el servicio autenticado proporciona `context.approval` con la `revision` aprobada y un `actionId` estable para ese envío. Lee ambos valores de tu propio registro de aprobación. Nunca los deduzcas del hash de la entrada. En las llamadas de agentes y MCP, el flujo de aprobación gestionado proporciona ambos valores.

Al confirmar la escritura, `change` debe comprobar el acceso, el número de comensales y la revisión aprobada y guardar como máximo una vez por ID de acción, todo de forma atómica. Durante la recuperación, `receipt` devuelve el comprobante correspondiente, `not_executed` si la escritura ya no puede llegar a confirmarse o `unknown` si el resultado es incierto.

## Almacenamiento de hilos

Las acciones de los agentes y de MCP requieren almacenamiento persistente de hilos. Las [llamadas directas](README.md#preview-and-save-on-one-endpoint) no lo necesitan. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al titular autenticado y a la reserva. Estos métodos de ejemplo guardan las instantáneas como texto JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

El SDK pasa una cadena opaca a `save`. Devuelve `undefined` desde `load` para un hilo nuevo. Mantén un bloqueo exclusivo por hilo que abarque todos los procesos de trabajo. Cada escritura debe confirmarse antes de devolver el control, incluido el registro del derecho a ejecutar la operación antes de que se inicie la acción. Una única transacción que abarcara todo el bloqueo retrasaría esa confirmación.

## De una pregunta a un cambio confirmado

Establece `version` para identificar el contrato almacenado. Cambia su valor cuando cambie el significado de las operaciones guardadas.

El modelo puede pedir un presupuesto mediante `previewInChat`. Usa `preview` si solo debe ver la oferta quien confirma el cambio.

Usa el modelo configurado y el contexto autorizado de la reserva. Muestra el presupuesto y espera el siguiente mensaje. La reserva sigue siendo para dos.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What would four guests cost?', { context })
```

Solo cuando el cliente pida un cambio, pasa su mensaje al mismo hilo. `confirmInApp` es tu interfaz. Muestra siempre la vista previa completa y espera un sí o un no explícito.

```ts
let result = await thread.run('Change my booking to four.', { context })
while (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await thread.resume({ actionId: result.actionId, approved }, { context })
}
```

Si cambia el precio, la siguiente vista previa tendrá un ID de acción nuevo. Nunca reutilices la decisión anterior. Solo `result.actionStatus === 'completed'` confirma que se ha guardado el cambio.

### Volver a abrir tras perder una respuesta

Guarda `thread.id` en la sesión autorizada antes de mostrar una oferta. Tras una desconexión, vuelve a verificar al cliente y la reserva y usa un contexto actualizado. Restaura el hilo guardado antes de plantearte un nuevo intento.

```ts
const reopened = agent.thread({ id: savedThreadId })
const pending = await reopened.restore({ context })
```

Si aún hay una vista previa pendiente, usa el mismo bucle de decisión con `reopened` y el resultado restaurado. En caso de `outcome_unknown`, [comprueba el comprobante original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio.

## Preparar un cambio en un formulario existente

El usuario puede editar un valor sugerido antes de pedir una vista previa. Un modelo sin herramientas rellena el formulario. Otro agente sin modelo propone la acción editada.

Reutiliza el esquema de entrada solo si la validación conserva los valores editables. En caso contrario, usa un esquema de formulario sencillo y aplica la transformación una sola vez al proponer la acción.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Al pulsar «Revisar» con los valores editados del formulario
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Vuelve a abrir el hilo devuelto para reanudar o restaurar la oferta. Muestra la vista previa completa y espera una decisión explícita.

## Editar una oferta y actualizar la pantalla

Para descartar una oferta y revisar los cambios, rechaza primero el ID de acción mostrado. Un mensaje de chat por sí solo deja la oferta pendiente. Usa contexto actualizado en cada operación. El SDK captura los argumentos editados al empezar el procesamiento.

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // Muestra la vista previa nueva y espera una decisión aparte.
  }
}
```

## Separar el aviso de operación del chat

Usa `finishReason` para el turno y `actionStatus` para la escritura. Si falla la recarga del registro, repite solo la lectura.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.ts) · [Almacenamiento en SQLite](../../test/worker.mjs) · [Aprobación por formulario](../../test/direct.mjs) · [Flujos de la aplicación](../../test/app-journeys.mjs)
