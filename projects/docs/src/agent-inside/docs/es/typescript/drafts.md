---
title: "Revisar, aprobar y recuperar cambios"
sourceRevision: 25ca4de9876bba5c589051eb77c080aaab4efd82a7c429721e41938086615443
---

Empieza con un [formulario editable](#draft-a-change-in-an-existing-form) o una [solicitud de chat](#from-a-question-to-a-confirmed-change). Ambos requieren [almacenamiento de ámbito limitado y un servicio que guarde comprobantes](../concepts/approval.md#what-the-host-guarantees). Los ejemplos siguientes son fragmentos de controladores asíncronos. Tu aplicación aporta formulario, contexto autenticado y almacenamiento.

## Preparar un cambio en un formulario existente

Un cliente pide añadir dos plazas a una reserva para dos. Proporciona al modelo la cantidad visible y reutiliza el esquema de entrada de la acción para la respuesta. El agente de borradores no tiene herramientas. El controlador independiente del formulario no tiene modelo, así que guardar una edición no puede iniciar otra generación. Muestra el borrador validado para cuatro en el formulario. El cliente lo cambia a tres y elige **Revisar**.

Reutiliza un esquema de entrada solo si la validación conserva los valores editables. Si transforma la entrada, por ejemplo sumando el anfitrión a los invitados, usa un esquema de formulario simple aparte para el borrador. Aplica la transformación una sola vez al proponer la entrada editada.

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

Ejecutar una acción por nombre inicia otro hilo. Ábrelo de nuevo con el ID devuelto para recuperar o reanudar la oferta. Muestra la vista previa para tres personas y el precio nuevo. Durante la aprobación no se ejecuta ningún modelo. Reanuda solo tras una decisión explícita sobre esa vista previa.

[Ejecuta el ejemplo de formulario](../../test/direct.mjs) con `./check.sh`. Recupera la oferta y verifica que la aprobación guarde tres comensales exactamente una vez.

## Editar una oferta y actualizar la pantalla

La aplicación puede mantener el formulario editable mientras carga el almacén. Una acción directa captura sus argumentos cuando el SDK empieza a procesar la llamada. Usa contexto autorizado actualizado en cada operación.

Si el usuario elige explícitamente descartar la oferta actual y editarla, recházala primero. Un nuevo mensaje de chat por sí solo es ambiguo. Mantén la oferta original pendiente hasta que el usuario decida.

En **Descartar y revisar cambios**, usa el ID de oferta original. Un hilo sin modelo admite `resume` y `restore`. Envía los valores editados mediante el agente solo tras rechazar la oferta correctamente.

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

Muestra primero el presupuesto. Pasa la respuesta real como `guestMessage`. Nunca generes consentimiento en nombre del cliente. Guarda el ID del hilo en la sesión autorizada. Para volver a abrirlo tras reiniciar usa el ID guardado y un `context` actualizado. Tu aplicación aporta `model`, `storage` y la interfaz de confirmación.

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
