---
title: "TypeScript Vista previa y aprobación"
sourceRevision: 5f65bee2682fae542463ae7d78dbb47d7f04f03934558499dd8792d2eda818c2
---

Usa un hilo para que el SDK espere la aprobación y vuelva a comprobar la oferta. El chat, MCP y los formularios que usan `agent.run(proposal)` admiten este flujo.

La llamada directa a una acción ejecuta el manejador de inmediato por defecto. Con [`preview: true`](#preview-and-save-on-one-endpoint), si el hash coincide, se ejecuta sin otro presupuesto. Tu aplicación gestiona la confirmación y la recuperación.

Para usar [los identificadores de acción y las vistas previas en llamadas directas](migration.md#changes-since-0.3.0), [compila el SDK desde el código fuente](../../CONTRIBUTING.md#build-and-check) con `npm run setup`.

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

El ID de herramienta `booking.update` permanece fijo. Cada oferta del hilo recibe su propio `actionId` e incluye la `revision` aprobada. Para guardar directamente, carga ambos valores del registro de aprobación de tu aplicación para ese cliente, esa reserva y esa entrada.

Al confirmar la escritura, `change` debe comprobar el acceso, el número de comensales y la revisión aprobada y guardar como máximo una vez por ID de acción, todo de forma atómica. Durante la recuperación, `receipt` devuelve el comprobante correspondiente, `not_executed` si la escritura ya no puede llegar a confirmarse o `unknown` si el resultado es incierto.

## Almacenamiento de hilos

Las acciones de los agentes y de MCP requieren almacenamiento persistente de hilos. Las [llamadas directas](#preview-and-save-on-one-endpoint) no lo necesitan. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al titular autenticado y a la reserva. Estos métodos de ejemplo guardan las instantáneas como texto JSON.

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

## Vista previa y guardado en un mismo endpoint

Este ejemplo define una herramienta independiente para las llamadas directas.

Para una reserva de uno a cuatro comensales, usa el mismo endpoint para mostrar el precio y guardar el cambio. Activa el modo de vista previa en el servidor. Acepta del cliente solo el número de comensales y el hash opcional. Tu aplicación proporciona la reserva autenticada.

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

### Vista previa

Devuelve desde `quote` un valor para `summary`, un valor privado para `revision` y un objeto `changes` no vacío. Las dos cadenas no pueden estar vacías ni contener solo espacios. El campo opcional `warnings` es un array de cadenas. La vista previa serializada debe caber en 16 KiB.

Llama a `await submit(booking, 4)`. Muestra el resumen, los cambios y las advertencias de `preview`. Conserva el valor de `hash` devuelto para la confirmación. La revisión se mantiene privada.

Para las vistas previas directas y las acciones de agentes y MCP, devuelve valores simples compatibles con JSON desde las transformaciones del esquema.

### Confirmación

Tras validar la entrada, el SDK calcula `hash` aplicando SHA-256 al array JSON `[toolId, normalizedInput]`. Usa el mismo SDK en ambas solicitudes.

| Decisión del cliente | Llamada al servidor | Resultado |
| --- | --- | --- |
| Confirmar cuatro comensales | `await submit(booking, 4, hash)` | Ejecutar `save` sin otro presupuesto y devolver el resultado validado. |
| Cambiar a tres comensales | `await submit(booking, 3, hash)` | Mostrar la nueva vista previa y volver a preguntar. |
| Cancelar | Sin llamada | La reserva no cambia. |

El modo de vista previa pasa JSON normalizado a ambos callbacks. Usa cadenas como claves y arrays explícitos cuando importe el orden. Distingue la salida de éxito de `{preview, hash}`.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas directas no proporcionan una revisión ni un ID de acción gestionados por el SDK. Para poder recuperar la operación incluso tras un reinicio, usa la [aprobación en el hilo](#define-an-action).

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.ts) · [Almacenamiento en SQLite](../../test/worker.mjs) · [Aprobación por formulario](../../test/direct.mjs) · [Flujos de la aplicación](../../test/app-journeys.mjs)
