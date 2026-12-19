---
title: "Pausar y reanudar una acción"
sourceRevision: 4377f028d3cd16a45a8e60584a0696593d69ae96194b54aba50b95291ef6eb8f
---

Un cliente quiere ampliar una reserva de dos a tres personas. Muestra el nuevo total antes de guardarla. Si el precio cambia durante la aprobación, vuelve a pedir confirmación. El servicio de reservas debe verificar los permisos del solicitante y la versión de la reserva en la misma transacción.

Use [propuesta de formulario](screen.md) si el invitado solo quiere editar el formulario. Para un controlador de estado del navegador que sea neutro en cuanto al framework, y que esté construido sobre `@agent-inside/core/client`, vea [Receta de interfaz de usuario sin controladores de aprobación](headless-ui.md).

## Definir la acción

Reutiliza [`bookingTools`](tools.md#ask-what-would-change) con la reserva seleccionada por el cliente en `context.booking`. La vista previa de `updateBooking` muestra el cambio de dos personas por 11 500 ¥ a tres por 15 500 ¥. Su `execute` pasa a `booking.change` la revisión aprobada y la clave de idempotencia.

## Registrar una vez y decidir en cada solicitud

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools: bookingTools })
  .threads({ conversations }, { version: 'booking-v1', ttlMs: 300_000 });
const thread = agent.startThread({ scope });
let turn = await thread.run('Change my booking to three', { context });
while (turn.finishReason === 'interrupted') {
  const { interruptId, summary, changes, warnings, expiresAt } = turn.interrupt;
  const approved = await showConfirmation({ summary, changes, warnings, expiresAt });
  turn = await thread.resume({ interruptId, approved }, { context });
}
console.log(turn.finishReason, turn.text);
```

Deriva [ámbito y contexto](http.md#per-user-tool-permissions) de la sesión actual del servidor. Para una solicitud de aprobación aparte, vuelve a abrir el hilo guardado con `agent.resumeThread(threadId, { scope })` y pasa contexto actualizado a `resume`. Reenvía solo `{ interruptId, approved }` desde la interfaz de decisión explícita. El entorno rechaza campos adicionales. Nunca interpretes texto libre como aprobación.

Usa `satisfies Tools<Context>` para conservar el tipo de cada herramienta. Con puntos de control activos y herramientas posiblemente solo de lectura, comprueba si existe `thread.resume` antes de llamarlo. Un mapa de solo lectura únicamente permite recuperar.

El TTL predeterminado es de cinco minutos. Cambia `execution.version` si introduces cambios incompatibles en la implementación o el esquema de la herramienta. Los argumentos deben conservarse al serializarlos y deserializarlos mediante JSON. El entorno de ejecución vuelve a validar la entrada original y compara el resultado del análisis con los argumentos guardados. Si `resume` tiene éxito, devuelve un RunResult de texto sin consumir recursos del modelo. La primera aprobación usa `reply(result)` si está configurado. Las aprobaciones repetidas devuelven `Action completed.`

## Comprobar el resultado

Cuando se resuelve `execute`, la operación se marca como completada. Adapta aquí los fallos del servicio, como `{ ok: false }`. Si se lanza un error después de asumir la operación, el resultado puede quedar indeterminado. [Reconciliémelo.](#reconcile-an-uncertain-write) antes de volver a intentar la operación.

Solo con `preview` se exige aprobación y el chat puede mostrar la [vista previa](tools.md#ask-what-would-change) antes de solicitar cambios. Usa `approval: 'required'` para mostrarla solo al confirmar.

Para una política explícita asigna a `approval` el valor `'required'`, `'not_required'` o una función que devuelva uno de ellos según la entrada validada y el contexto. Ofrece `preview` sin efectos secundarios para políticas obligatorias o dinámicas. Solo una constante `'not_required'` permite omitirlo. Una vista previa fallida o inválida detiene la ejecución.

Devuelve JSON simple de hasta 16 KiB con `revision` y `summary` no vacíos, un objeto `changes` y, opcionalmente, un array de cadenas `warnings`. Cada cambio incluye un valor `before`, un valor `after` o ambos. En el resumen que verá el usuario, incluye todos los detalles relevantes, también los cargos y las advertencias.

El entorno de ejecución vuelve a calcular la vista previa antes de una escritura confirmada. Cualquier cambio de campo, incluso de una advertencia o una tarifa en la misma revisión, exige una nueva decisión. Se ignora el orden de las claves de los objetos. Una interrupción renovada tiene un nuevo identificador y mantiene la caducidad original. Muestra el resumen actualizado y solicita otra decisión. La capa de negocio API debe comprobar los permisos, la disponibilidad y `expectedVersion` de forma atómica junto con la escritura y aplicar la clave de idempotencia proporcionada. Devuelve `{ status: 'version_conflict' }` solo si la escritura condicional no surtió efecto y se necesita otra vista previa.

Una acción que se requiere, pero sin un flujo de confirmación que permita retrasarla, se detiene en el punto `confirmation_required`. Las llamadas independientes y las llamadas de tipo MCP no pueden consumir las aprobaciones del agente. Utilice `'not_required'` solo cuando la ejecución inmediata sea segura, o cuando otro nivel de verificación confiable impida la ejecución de la acción.

## Elegir quién revisa la vista previa

El conjunto `execution.requireApproval: true` requiere que se obtenga el consentimiento humano, incluso para las acciones que se deben realizar de inmediato. Una acción que no cuenta con una vista previa válida no puede ejecutarse bajo esa política. Se debe proporcionar `execution.reviewPreview` para solicitar al modelo seleccionado por el host si desea continuar con la acción. Por ejemplo, un host puede pedirle al modelo de revisión que verifique si la tarifa está dentro de los límites establecidos por el cliente.

```ts
async function reviewPreview(display: Omit<ToolPreview, 'revision'>) {
  return (await reviewModel.check(display)) === 'continue' ? 'continue' as const : 'stop' as const;
}
```

El callback recibe el resumen, los cambios realizados y, si es necesario, las advertencias. El host es el responsable de la conexión con su modelo, así como de los costos y los tiempos de espera. Al devolver `'continue'`, se mantienen todos los requisitos de aprobación humana. Un objetivo que ha sido modificado debe ser revisado nuevamente antes de que se pueda emitir una nueva interrupción. Una resumen que coincida con los requisitos no requiere ningún tipo de inferencia adicional. Es importante mantener los datos

## Almacenamiento y recuperación ante fallos

Se debe utilizar una clave persistente `ThreadStore` junto con `withLock`. Se debe almacenar la cadena completa de la instantánea, incluyendo el registro de interrupciones privado, bajo esa clave opaca. Se debe proteger este registro de la misma manera que los datos originales. Se debe mantener un bloqueo exclusivo entre los diferentes trabajadores durante el proceso de carga, reclamo, ejecución de negocios y almacenamiento de datos. Cada almacenamiento debe ser duradero, asegurando que su promesa se cumpla. Una transacción que pueda revertir los cambios realizados después de un escritura, o que pued

| Estado | Comportamiento |
| --- | --- |
| Pendiente | La carrera ya ha terminado y su bloqueo se ha liberado. Hay un nuevo mensaje que entra en conflicto con los anteriores, hasta que se tome una decisión o expire el tiempo establecido. |
| Vencido, inválido o rechazado | La orden original ya no puede ejecutarse. Es necesario realizar una nueva solicitud, y esta debe ser revisada nuevamente. |
| Reclamada | Registra la operación de forma persistente antes de escribir. Nunca reintentes una escritura de resultado incierto. |
| Completado. | Mientras el comprobante siga vigente, una aprobación repetida devuelve `Action completed.`. El siguiente turno reemplaza el comprobante. |

Cuando se presente la siguiente pregunta en el mismo hilo de comunicación autorizado, Workers y AI SDK pasan el estado de aprobación completado o rechazado a la fase de generación y revisión. Este mensaje no contiene ningún identificador de aprobación, argumentos ni resultados. Una solicitud para detener la operación no puede anular una operación ya completada. Se debe mostrar el resultado registrado y se debe solicitar una nueva aprobación para cualquier caso de anulación.

Si se pierde el proceso de trabajo o no se guarda el comprobante, el hilo ya reclamado rechaza nuevas tareas. Mantén el mismo bloqueo del almacén al cotejar el ID de interrupción con API antes de marcar el registro como completado o invalidado.

El observador del servidor recibe `interrupt.created` después de que el registro pendiente se guarde, y `interrupt.resolved` después de que se tome la primera decisión durable. La aprobación marca que el reclamo está guardado. Los demás resultados son rechazados, caducados o inválidos. La caducidad se observa al momento del acceso. Los eventos son telemetría de mejor esfuerzo, sin identificadores de aprobación, y nunca reemplazan los recibos.

### Cancelar una operación pendiente

Desconectar, cerrar una transmisión o cancelar una solicitud HTTP no revoca la solicitud de aprobación guardada. Para cancelarla, se debe enviar `approved: false` con el identificador exacto de la solicitud. La decisión más válida entre todos los dispositivos prevalece. La cancelación no puede anular una operación de escritura ya realizada. Solo el principal original, dentro del mismo ámbito de autorización, puede tomar esa decisión. No se debe sustituir al solicitante para delegar la aprobación. MCP y `bindTools()` ejercen de forma independiente las funciones de otorgamiento de permisos y confirmación, y no tienen acceso a las decisiones guardadas.

### Verificar una escritura de resultado incierto

Una acción puede suministrar `reconcile: async ({ idempotencyKey, context, abortSignal }) =>
context.booking.lookupOutcome(idempotencyKey, abortSignal)`. Consulta el registro de datos empresariales autorizado, utilizando la misma clave que envió en `execute`. Devuelve `completed`, `not_executed` (en definitiva, no hay efecto alguno, incluyendo las operaciones en curso), o `unknown`. La ausencia en un índice eventualmente consistente es desconocida.

Para una operación que se reclama, se debe presentar nuevamente el documento de aprobación original, o utilizar `thread.recover(runId)` con puntos de control. Bajo el bloqueo de hilos, el tiempo de ejecución verifica nuevamente la autorización y la versión de ejecución. Si la operación incluye un punto de control de ejecución, el cuenta de presupuesto también debe coincidir con el cuenta guardado. Con solo interrupciones, la operación no almacena ningún cuenta de presupuesto.

Incluso después de que la fecha de vencimiento haya pasado, la reconciliación solo consulta el estado de la operación. Nunca invoca el modelo ni intenta volver a realizar la escritura. Los resultados confirmados reemplazan la solicitud con un documento de recepción. Se requiere una nueva solicitud después de que la operación no se haya ejecutado. Los resultados desconocidos, las excepciones y los controladores faltantes dejan la solicitud bloqueada. La propia búsqueda debe ser seg
