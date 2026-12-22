---
title: "Aprobación y recuperación"
sourceRevision: 05e2392f17f7b72cf8fa829b55e33e4a36b7839ceb623603c55693b2f980dd5c
---

Tanto un [formulario editable](#draft-a-change-in-an-existing-form) como una [solicitud de chat](#from-a-question-to-a-confirmed-change) requieren [almacenamiento de ámbito limitado y un servicio que registre comprobantes](../concepts/approval.md#what-the-host-guarantees). Los siguientes ejemplos son fragmentos de controladores asíncronos. Tu aplicación proporciona el formulario, el contexto autenticado y el almacenamiento.

## Preparar un cambio en un formulario existente

Un agente de borradores rellena un formulario editable sin acceso a herramientas. Otro agente sin modelo propone los valores editados por el cliente para su aprobación. Reutiliza el esquema de entrada de la acción solo si la validación conserva esos valores. En caso contrario usa un esquema de formulario sencillo y aplica las transformaciones una vez al proponer el cambio.

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Al pulsar «Revisar» con los valores editados del formulario
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Vuelve a abrir el hilo devuelto para reanudar o restaurar la oferta. Muestra la vista previa completa y espera una decisión explícita.

[Ejecuta el ejemplo de formulario](../../test/direct.mjs) con `npm test`. Recupera la oferta editada y verifica que la aprobación guarde el cambio exactamente una vez.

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

## De una pregunta a un cambio confirmado

Usa `preview` solo para confirmar. Elige `previewInChat` cuando el modelo pueda ver una estimación de solo lectura. Ambas opciones devuelven un `revision` privado que el servicio comprueba al confirmar la transacción.

Muestra el presupuesto y pasa la respuesta real del cliente como `guestMessage`. Guarda el ID del hilo en la sesión autorizada y reconstruye `context` al volver a abrirlo. La aplicación proporciona `model`, `storage` y la interfaz de confirmación.

El almacén implementa `withLock`, `load` y `save`. Cada guardado debe confirmar la transacción antes de volver.

[Herramientas de reservas](../../test/booking.ts) · [Host SQLite](../../test/worker.mjs)

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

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

Si se pierde la respuesta, [recupera el hilo original](../concepts/recovery.md) antes de reintentar. Si cambian las condiciones presenta la oferta nueva y espera otra decisión. Usa siempre el ID de acción mostrado con la oferta.

## Separar el aviso de operación del chat

Usa `finishReason` para el turno y `actionStatus` para la escritura. [Comprueba el resultado](../concepts/recovery.md) antes de mostrar el éxito. Si falla la actualización del registro repite solo la lectura.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await bookingTools.booking({}, { context })
  renderBooking(current)
}
```

Consulta los [recorridos de la aplicación](../../test/app-journeys.mjs) para ver ejemplos completos con registros sintéticos.
