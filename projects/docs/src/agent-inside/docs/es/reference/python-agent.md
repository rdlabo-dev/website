---
title: "Referencia de la API del agente (Python)"
sourceRevision: 3e417f4ab01815b2eb68b1ecb8a117b40b23721db1d669d84b0e5bee3aeee441
---

## Agent()

| Parámetro | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `model` | [Objeto con `generate`](python-models.md#what-model-accepts) o [tres modelos](../python/agent.md#route-questions-by-difficulty) | Sí | — | Genera una respuesta o propone llamadas. |
| `router` | [Objeto con `generate`](python-models.md#how-the-sdk-selects-a-model) | No | `routine` con tres niveles | Elige qué nivel procesa cada pregunta. Omítelo con un solo modelo. |
| `tools` | Secuencia de funciones decoradas | No | Vacía | Registra solo las operaciones necesarias para este agente. |
| `limits["max_steps"]` | Entero de 1 a 255 | No | 5 | [Pasos por pregunta](../python/agent.md#limit-steps-per-question), incluidas las correcciones. Si el último paso termina con una consulta completada o repetida, el modelo puede dar una respuesta más sin herramientas. |
| `version` | string | Con acciones | Ninguno | Identifica el contrato guardado. |
| `logger` | [Registrador](logging.md) | No | Ninguno | Registra eventos de diagnóstico. |

## async agent.run()

Pasa la pregunta seguida de los argumentos con nombre. Consulta [contexto e historial](context.md) para saber qué ve el modelo.

| Parámetro | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `question` | string | Al preguntar | — | Mensaje del usuario. |
| `context` | Definido por la aplicación | Si las herramientas lo necesitan | Ninguno | Pasa a las herramientas los valores establecidos por la aplicación, los permisos actuales y los servicios. |
| `storage` | [Almacenamiento de hilos](../python/storage.md) | Acciones o hilos guardados | Ninguno | Guarda los turnos para el solicitante actual. |
| `new_thread_id` | Cadena UUID | No | Se genera si hay almacenamiento | [Recuperar la primera respuesta](../python/storage.md#recover-a-missing-first-reply). Requiere almacenamiento. Omite `thread_id`. |
| `thread_id` | Cadena UUID | Al continuar | Nuevo hilo si hay almacenamiento | [Continúa una conversación guardada](../python/agent.md#run-the-agent). |
| `instructions` | string | No | Ninguno | Directrices de confianza de la aplicación para este turno. |
| `ephemeral` | Objeto JSON | No | Ninguno | Datos visibles para el modelo en este turno. |
| `files` | [Adjuntos](../python/agent.md#attach-images-and-pdfs) | No | Vacío | Envía los archivos en orden. |
| `output` | Tipo de Python | No | Texto | Solicita una [respuesta tipada](../python/agent.md#get-a-typed-response). |
| `token_budget` | Entero | No | Sin presupuesto personalizado | Comprobar los tokens disponibles antes de cada solicitud de clasificación o generación. |
| `preview` | Boolean | No | `True` | Exige aprobación humana. Solo el anfitrión puede cambiarlo. |
| `approval_timeout_ms` | Entero | No | 900000 | Duración positiva en milisegundos por propuesta. |

### Aprobar o rechazar una propuesta

Omite la pregunta. Proporciona solo estos campos junto con el mismo `storage` con su ámbito y un `context` actualizado. El agente necesita una acción registrada para [aceptar una decisión](../python/approval.md#request-approval-in-chat).

| Parámetro | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `action_id` | string | Sí | — | Usa el ID de la propuesta mostrada. |
| `action` | string | Sí | — | Envía `approve` o `reject` tras la elección. |

## agent.stream()

Usa la misma pregunta y opciones que en `agent.run()`. Envía las decisiones de aprobación mediante `agent.run()`. Al llamar a `agent.stream()`, el turno comienza de inmediato y obtienes un `StreamResult` con tres miembros.

- Recorre `stream` para recibir [eventos de progreso, texto y reinicio](../python/agent.md#track-the-agent-loop). El texto es provisional. En turnos con acciones autorizadas, salida estructurada o adjuntos se retiene el texto hasta el resultado final.
- Espera a `result` para obtener el resultado aunque el flujo no emita texto. Si el proveedor se desconecta antes de indicar que ha terminado, el turno falla.
- Si dejas de leer antes de tiempo, espera a `close()` para cancelar y aguardar la limpieza. La cancelación no deshace escrituras ya iniciadas.

## Resultado

Consulta `result.status` para decidir el siguiente paso de la aplicación.

| Estado | Qué hacer |
| --- | --- |
| `completed` | Lee `result.output` para obtener la respuesta de texto o con tipo. |
| `pending` | [Muestra la propuesta y solicita una decisión](../python/approval.md#approve-or-reject). |
| `executed` | Muestra la confirmación pública de `output` y recarga el registro. |
| `rejected` | El usuario rechazó la propuesta. Deja el registro intacto. |
| `not_executed` | El servicio confirmó que no hubo escritura. Actualiza los datos antes de proponer un cambio. |
| `outcome_unknown` | [Verifica el comprobante original](errors.md#when-the-outcome-is-unknown) antes de reintentar. |

| Atributo | Tipo | Disponibilidad |
| --- | --- | --- |
| `status` | string | Siempre. Consulta los seis estados anteriores. |
| `usage` | Usage | [Solicitudes al modelo y tokens declarados](../python/agent.md#log-calls-and-token-usage) solo para esta llamada. |
| `thread_id` | string | Cuando se devuelve un ID de hilo para el almacenamiento. |
| `output` | Texto o respuesta tipada | `completed` proporciona la respuesta. `executed`, `rejected` y `not_executed` proporcionan el texto del comprobante. |
| `action_id` | string | Propuesta pendiente, comprobante u `outcome_unknown`. |
| `tool_id` | string | Solo en propuestas pendientes. Identifica la definición de la herramienta. |
| `summary` | string | Solo en propuestas pendientes. |
| `changes` | Objeto | Solo en propuestas pendientes. |
| `warnings` | Lista de cadenas | Opcional en propuestas pendientes. |
| `expires_at` | Entero | Solo en propuestas pendientes. Tiempo Unix en milisegundos. |

## Gestionar un turno detenido

Captura `AgentError` de `agent_inside` y revisa `reason` y `limit_reason`. Las excepciones de la aplicación se propagan por separado. [Elige cómo recuperar la operación](errors.md#when-a-turn-stops) antes de reintentar una escritura.

## async agent.restore()

`await agent.restore(thread_id, context=context, storage=storage)` devuelve la [conversación guardada y el último resultado](../python/agent.md#retrieve-a-conversation). Proporciona `context` si las herramientas lo requieren.

Para restaurar una respuesta estructurada de `run` o `stream`, pasa su esquema de objeto en `output`. El esquema debe aceptar el JSON guardado sin modificar su valor. Una respuesta de texto sin formato, una respuesta anterior sin registro de salida estructurada o datos incompatibles provocan `thread_conflict`. Omite `output` para leer la respuesta guardada como texto. Esta opción solo afecta a las respuestas con estado `completed`.

## async agent.handle()

Atiende preguntas, decisiones y solicitudes de restauración desde un solo [endpoint HTTP autenticado](../examples/http.md).

`await agent.handle(scope, receive, send, context=context, storage=storage)` envía la respuesta y devuelve `None`.

| Argumento ASGI obligatorio | Tipo | Finalidad |
| --- | --- | --- |
| `scope` | Diccionario | Metadatos de la solicitud HTTP. |
| `receive` | Invocable asíncrono | Lee eventos de solicitud. |
| `send` | Invocable asíncrono | Envía eventos de respuesta. |

Las opciones del anfitrión son `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` y `approval_timeout_ms`, con los [mismos valores predeterminados que para una pregunta](#async-agentrun).

[Referencia de Python](python.md#agent)
