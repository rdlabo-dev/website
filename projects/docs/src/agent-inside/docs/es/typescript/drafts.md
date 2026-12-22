---
title: "Implementar la aprobación · TypeScript"
sourceRevision: 6838647a6ba0717379bd2fb606b99f876b95dc70a67838d13748440a1cbaf9e4
---

Una acción puede empezar en el chat o en un formulario. En ambos casos se genera una oferta que el usuario puede revisar antes de que la aplicación guarde nada.

## Definir una acción

Aquí `context` es tu servicio de reservas con autenticación (`Booking`). `quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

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
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute: ({ guests }, { context, revision, actionId }) =>
    context.change(guests, revision, actionId),
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Al confirmar la escritura, `change` debe comprobar el acceso y la revisión aprobada y guardar como máximo una vez por ID de acción, todo de forma atómica. Durante la recuperación, `receipt` devuelve el comprobante correspondiente, `not_executed` si la escritura ya no puede llegar a confirmarse o `unknown` si el resultado es incierto.

## De una pregunta a un cambio confirmado

El modelo puede pedir un presupuesto mediante `previewInChat`. Usa `preview` si solo debe ver la oferta quien confirma el cambio. Usa almacenamiento persistente con un bloqueo exclusivo por hilo. Implementa `withLock`, `load` y `save`. Confirma cada escritura antes de devolver el control.

Muestra el presupuesto. Pasa el siguiente mensaje del cliente como `guestMessage` y muestra la oferta resultante, si la hay, en la interfaz de confirmación. Guarda el ID del hilo en la sesión autorizada y obtén un contexto actualizado al volver a abrirlo.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What if I changed my booking to four?', { context })
// Solo al recibir el siguiente mensaje del cliente tras mostrar el presupuesto
const offer = await thread.run(guestMessage, { context })

// Al volver a abrir, una vez que el host autorice el ID guardado para este cliente
const reopened = agent.thread({ id: thread.id })
let result = await reopened.restore({ context })

if (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await reopened.resume({ actionId: result.actionId, approved }, { context })
}
if (result.actionStatus === 'completed') await context.receipt(result.actionId)
```

Vincula la decisión al ID de acción que aparece en pantalla. Si cambian las condiciones, muestra la nueva vista previa y espera otra decisión. Si se pierde la respuesta, restaura el hilo original antes de ofrecer un nuevo intento.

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

[Almacenamiento y garantías de escritura](../concepts/approval.md#what-the-host-guarantees) · [Recuperación](../concepts/recovery.md)

[Cálculo de precios](../../test/booking.ts) · [Almacenamiento en SQLite](../../test/worker.mjs) · [Aprobación por formulario](../../test/direct.mjs) · [Flujos de la aplicación](../../test/app-journeys.mjs)
