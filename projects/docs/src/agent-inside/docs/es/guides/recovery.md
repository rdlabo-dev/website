---
title: "Recuperación"
sourceRevision: 3f792e606d56b07acddcfce0cc22f8fc98318c31475914659357486b31372d04
---

Captura las excepciones de las herramientas donde llamas al SDK. Una lectura o la primera vista previa pueden generar excepciones. Al procesar una decisión también pueden producirse durante la nueva vista previa o la escritura aprobada. Tu aplicación decide si reintentar.

Si se pierde la conexión tras pulsar **Confirmar**, la reserva podría haber cambiado ya. Guarda el ID del hilo y el ID de acción mostrado en la sesión autorizada antes de enviar la decisión.

- **Chat.** Restaura el hilo original con el agente.
- **Función, formulario o MCP.** Llama a `restore` en la misma acción con el ID del hilo, el almacenamiento delimitado y la versión original del contrato. Para MCP, usa la versión del servidor.
- **Escrituras inmediatas.** Proporciona un ID de solicitud de la aplicación para evitar duplicados. Si pierdes la primera respuesta antes de recibir el ID del hilo, busca el envío en tu servicio antes de reintentar.

## Turnos interrumpidos

Captura `AgentError` de `@agent-inside/core` o `agent_inside` y revisa `reason`. El mensaje de excepción sugiere al desarrollador el siguiente paso. Basa las decisiones en los campos, ya que el texto puede cambiar. Las excepciones de la aplicación y la cancelación se propagan por separado. Si recibes `outcome_unknown`, verifica la escritura original.

| Campo de la excepción | Tipo | Disponibilidad |
| --- | --- | --- |
| `reason` | string | Siempre. Consulta la tabla siguiente. |
| `limitReason` (Python `limit_reason`) | string | Detalle opcional de `limit`. Puede ser `request_size` o `token_budget`. |

| Motivo | Siguiente paso |
| --- | --- |
| `thread_conflict` | Comprueba el ámbito del solicitante y el ID del hilo. Para una acción, recupera la oferta o el comprobante más reciente antes de volver a decidir. |
| `limit` | Revisa `limitReason` (Python `limit_reason`) cuando esté disponible. [Reduce la solicitud o ajusta el presupuesto](context.md#limits). |
| `max_steps` | Acota la pregunta o reduce las consultas. Repetir la misma solicitud puede volver a alcanzar el límite de pasos. |
| `error` | Revisa el registro del turno, la respuesta del proveedor y el esquema de salida. Verifica cualquier posible escritura antes de reintentar. |

## Cancelación

Interrumpe la solicitud de TypeScript con una señal `AbortSignal` o cancela la tarea de Python. Las lecturas y vistas previas asíncronas deben transmitir la señal o dejar que se propague `asyncio.CancelledError`. Una llamada síncrona no puede interrumpirse durante su ejecución.

El entorno de ejecución reserva el derecho a ejecutar las escrituras aprobadas y las inmediatas realizadas mediante un agente o MCP. Cancelar antes de la reserva impide la ejecución. Si se cancela mientras se guarda la reserva de ejecución, el entorno completa ese trámite y registra `not_executed` si se detuvo la escritura. Una vez enviada la escritura reservada, sigue ejecutándola e intenta guardar el comprobante aunque el solicitante se desconecte. Si tienes el ID del hilo, restáuralo para comprobar el resultado.

Una llamada directa a la función de acción con `preview: false` o `preview=False` omite la reserva de ejecución. La cancelación puede interrumpir la llamada y el SDK no guarda ningún comprobante. Consulta el servicio con el ID de solicitud de tu aplicación antes de reintentar.

## Recuperar la operación

Vuelve a autorizar al propietario original y el recurso. Usa el ID de hilo guardado y contexto actualizado.

```ts
const result = await agent.restore(threadId, { context, storage })
```

```python
result = await agent.restore(thread_id, context=context, storage=storage)
```

La recuperación devuelve el último estado del hilo. Antes de mostrar que la operación se completó, verifica que el comprobante corresponda al ID de acción enviado. Si se perdió una respuesta con una oferta nueva, muestra la vista previa recuperada y vuelve a preguntar. Nunca apliques la decisión anterior al nuevo ID.

| Resultado | Qué hacer |
| --- | --- |
| `pending` | Muestra la vista previa completa y espera una decisión explícita. |
| `executed` | Muestra la confirmación y recarga el registro. Si falla la lectura, reintenta solo la lectura. |
| `rejected` o `not_executed` | Informa al cliente de que no se realizó el cambio. |
| `outcome_unknown` | Mantén la operación bloqueada y resuélvela con el servicio original. |
| `null` o `None` | Este hilo no tiene ninguna oferta ni comprobante vigente. |
| Excepción con `thread_conflict` en el registro | Comprueba el propietario, las herramientas autorizadas y la versión del contrato antes de reabrir el hilo. |

## Verificar el comprobante

Si el SDK guardó un comprobante antes de perderse la respuesta, `restore()` lo devuelve. Si solo guardó la reserva de ejecución, `restore()` devuelve `outcome_unknown` sin llamar a la herramienta. El proceso pudo detenerse antes del envío o después de que el servicio confirmara la escritura. El hilo original sigue bloqueado incluso cuando caduca la oferta.

Comprueba la operación original en tu servicio con el ID de acción guardado antes de la aprobación.

- Si el servicio confirma el cambio, muestra el resultado y actualiza la reserva.
- Si el servicio garantiza que la escritura original ya no podrá confirmarse, puedes solicitar otra aprobación en un hilo nuevo.
- En los demás casos, deja el cambio en espera y remítelo para su investigación. Ni la falta de comprobante ni la coincidencia del número de comensales bastan para saber qué ocurrió. Un hilo nuevo recibe un ID de acción distinto y podría duplicar la escritura.

Para una confirmación pública, devuelve `status: "completed"` y `text` al ejecutar la acción. Incluye ambos campos en el esquema de salida. Los demás resultados correctos reciben una confirmación genérica. El mensaje se incorpora a la conversación, así que evita incluir datos privados.

Repetir una decisión idéntica puede devolver el último comprobante. Una decisión obsoleta o contraria no puede escribir. El siguiente turno guardado sustituye la última decisión. Consulta las [pruebas de reinicio](../../test/journey.py).

## Estado almacenado

Rust registra los pares completos de preguntas y respuestas y el catálogo autorizado. La aprobación añade la pregunta actual, el ID de acción, el ID de herramienta, la llamada, las condiciones y el vencimiento. Antes del envío, la operación conserva solo el estado, el ID de acción, el ID de herramienta, el nombre registrado y la pregunta. Al resolverse, la pregunta se incorpora al diálogo. Para una nueva entrega solo hacen falta el último ID de acción y su estado.

## Redirigir el tráfico de forma segura

Una oferta pendiente o una escritura con ejecución reservada requieren el nombre de registro y el ID de herramienta originales. Si el ID es distinto o falta, la operación se detiene antes de la vista previa, la ejecución o la recuperación. El SDK genera una excepción. Si se ha configurado el registro de turnos, indica `thread_conflict`. HTTP devuelve 409 para una solicitud válida en conflicto, o un evento de error SSE. Los comprobantes de operaciones completadas y el historial siguen disponibles si coinciden el propietario, el catálogo y la versión del contrato.

Para los hilos de chat de v0.4.0, conserva el mismo ámbito de almacenamiento, las herramientas autorizadas y la versión del contrato.

- **Pendiente** — La nueva versión no permite aprobar o rechazar un ID de acción que sea solo un UUID. Completa la decisión en la versión anterior o espera a que caduque. Tras la caducidad, la recuperación no devuelve ninguna oferta y una pregunta nueva puede continuar el hilo con UUID. Solicita una decisión nueva para cada oferta nueva.
- **Ejecución reservada** — La recuperación devuelve `outcome_unknown`. Comprueba el servicio original antes de iniciar otra escritura, incluso tras la caducidad.
- **Comprobante** — La recuperación lee el resultado guardado sin volver a ejecutar la acción. Conserva el ID de acción original para buscar el comprobante.

Si usas ID de hilo personalizados, recupera los comprobantes y las reservas de ejecución con el SDK. Para seguir preguntando, inicia una conversación con un UUID generado por el SDK. HTTP rechaza con 400 los ID de hilo que no sean UUID y los cuerpos de decisión antiguos.

Al migrar desde instantáneas sin ID de herramienta, completa las aprobaciones pendientes en el despliegue anterior o pide una nueva confirmación en un hilo nuevo. Si ya se registró el derecho a ejecutar una escritura, **consulta el servicio original por ID de acción antes de reintentarla**. Un conflicto no demuestra que la escritura haya fallado. No rellenes los ID ausentes con los del catálogo actual.

### Formatos de almacenamiento incompatibles

Para despliegues incompatibles, usa versiones de contrato y espacios de nombres de almacenamiento distintos durante la actualización gradual. No hay migración automática de formatos de instantánea anteriores.

1. Pausa las escrituras nuevas en el despliegue anterior. Completa allí las aprobaciones pendientes o deja que caduquen. Verifica las escrituras inciertas en el servicio original antes de reintentarlas.
2. Separa las instantáneas antiguas. Inicia los hilos nuevos en un espacio de nombres de almacenamiento nuevo limitado al usuario autenticado y al recurso. Nunca reutilices una aprobación anterior con una herramienta nueva.
3. Comprueba el acceso, la aprobación, el rechazo y la recuperación con una reserva de prueba antes de redirigir el tráfico. Para revertir el despliegue, pausa las escrituras y comprueba primero las escrituras inciertas de la nueva versión. Vuelve a abrir solo el espacio de nombres anterior con el código antiguo. Comprueba de nuevo los registros de negocio antes de aceptar un cambio.

[Aprobación](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
