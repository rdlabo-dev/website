---
title: "Referencia de la API del agente (TypeScript)"
sourceRevision: 06d56e3be2bd566db9f2daed28e5035d35e707302e5a5e8699a5a9ca21f7fad6
---

## createAgent()

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `model` | [Modelo de lenguaje](typescript-models.md#what-model-accepts) o [tres modelos](../typescript/agent.md#route-questions-by-difficulty) | Sí | — | Genera una respuesta o propone llamadas. |
| `router` | [Modelo de lenguaje](typescript-models.md#how-the-sdk-selects-a-model) | No | `routine` con tres niveles | Elige qué nivel procesa cada pregunta. Omítelo con un solo modelo. |
| `tools` | Mapa de herramientas por nombre | No | Vacío | Registra solo las operaciones necesarias para este agente. |
| `limits.maxSteps` | Entero de 1 a 255 | No | 5 | [Pasos por pregunta](../typescript/agent.md#limit-steps-per-question), incluidas las correcciones. Si el último paso termina con una consulta completada o repetida, el modelo puede dar una respuesta más sin herramientas. |
| `version` | string | Con acciones | Ninguno | Identifica el contrato guardado. |
| `logger` | [Registrador](logging.md) | No | Ninguno | Registra eventos de diagnóstico. |

## async agent.run()

Pasa la pregunta como primer argumento y un objeto con cualquiera de las siguientes propiedades como segundo. Consulta [contexto e historial](context.md) para saber qué ve el modelo.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `context` | Definido por la aplicación | Si las herramientas lo necesitan | Ninguno | Pasa a las herramientas los valores establecidos por la aplicación, los permisos actuales y los servicios. |
| `storage` | [Almacenamiento de hilos](../typescript/storage.md) | Acciones o hilos guardados | Ninguno | Guarda los turnos para el solicitante actual. |
| `newThreadId` | Cadena UUID | No | Se genera si hay almacenamiento | [Recuperar la primera respuesta](../typescript/storage.md#recover-a-missing-first-reply). Requiere almacenamiento. Omite `threadId`. |
| `threadId` | Cadena UUID | Al continuar | Nuevo hilo si hay almacenamiento | [Continúa una conversación guardada](../typescript/agent.md#run-the-agent). |
| `instructions` | string | No | Ninguno | Directrices de confianza de la aplicación para este turno. |
| `ephemeral` | Objeto JSON | No | Ninguno | Proporciona al modelo [datos que debe considerar](../typescript/agent.md#give-the-model-information-from-your-app) para esta pregunta. |
| `files` | [Adjuntos](../typescript/agent.md#attach-images-and-pdfs) | No | Vacío | Envía los archivos en orden. |
| `output` | Esquema de objeto | No | Texto | Solicita una [respuesta tipada](../typescript/agent.md#get-a-typed-response). |
| `tokenBudget` | Entero | No | Sin presupuesto personalizado | Comprobar los tokens disponibles antes de cada solicitud de clasificación o generación. |
| `preview` | Boolean | No | `true` | Exige aprobación humana. Solo el anfitrión puede cambiarlo. |
| `approvalTimeoutMs` | Entero | No | 900000 | Duración positiva en milisegundos por propuesta. |
| `signal` | AbortSignal | No | Ninguno | Solicita la cancelación. |

### Aprobar o rechazar una propuesta

Omite la pregunta. Proporciona solo estos campos junto con el mismo `storage` con su ámbito y un `context` actualizado (y, opcionalmente, `signal`). El agente necesita una acción registrada para [aceptar una decisión](../typescript/approval.md#request-approval-in-chat).

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `actionId` | string | Sí | — | Usa el ID de la propuesta mostrada. |
| `action` | string | Sí | — | Envía `approve` o `reject` tras la elección. |

## agent.stream()

Usa la misma pregunta y opciones que en `agent.run()`. Envía las decisiones de aprobación mediante `agent.run()`. Al llamar a `agent.stream()`, el turno comienza de inmediato y obtienes un `StreamResult` con tres miembros.

- Recorre `stream` para recibir [eventos de progreso, texto y reinicio](../typescript/agent.md#track-the-agent-loop). El texto es provisional. En turnos con acciones autorizadas, salida estructurada o adjuntos se retiene el texto hasta el resultado final.
- Se excluyen los mensajes de OpenAI Responses marcados como `commentary`. Si un mensaje empieza sin fase, se retiene el texto hasta que se cierre el elemento para poder excluirlo si la etiqueta `commentary` llega más tarde.
- Espera a `result` para obtener el resultado aunque el flujo no emita texto. Si el proveedor se desconecta antes de indicar que ha terminado, el turno falla.
- Si dejas de leer antes de tiempo, espera a `close()` para cancelar y aguardar la limpieza. La cancelación no deshace escrituras ya iniciadas.

## Resultado

Comprueba el `status` del resultado de `agent.run()` para decidir el siguiente paso. Si la llamada lanza una excepción, comprueba el [motivo de la detención](errors.md#when-a-turn-stops).

| Estado | Qué hacer |
| --- | --- |
| `completed` | Lee `result.output` para obtener la respuesta de texto o con tipo. |
| `pending` | [Muestra la propuesta y solicita una decisión](../typescript/approval.md#request-approval-in-chat). |
| `executed` | Muestra la confirmación pública de `output` y recarga el registro. |
| `rejected` | El usuario rechazó la propuesta. Deja el registro intacto. |
| `not_executed` | El servicio confirmó que no hubo escritura. Actualiza los datos antes de proponer un cambio. |
| `outcome_unknown` | [Verifica el comprobante original](errors.md#when-the-outcome-is-unknown) antes de reintentar. |

| Propiedad | Tipo | Disponibilidad |
| --- | --- | --- |
| `status` | string | Siempre. Consulta los seis estados anteriores. |
| `usage` | Usage | [Solicitudes al modelo y tokens declarados](../typescript/agent.md#log-calls-and-token-usage) solo para esta llamada. |
| `threadId` | string | Cuando se devuelve un ID de hilo para el almacenamiento. |
| `output` | Texto o respuesta tipada | `completed` proporciona la respuesta. `executed`, `rejected` y `not_executed` proporcionan el texto del comprobante. |
| `actionId` | string | Propuesta pendiente, comprobante u `outcome_unknown`. |
| `toolId` | string | Solo en propuestas pendientes. Identifica la definición de la herramienta. |
| `summary` | string | Solo en propuestas pendientes. |
| `changes` | Objeto | Solo en propuestas pendientes. |
| `warnings` | Lista de cadenas | Opcional en propuestas pendientes. |
| `expiresAt` | Entero | Solo en propuestas pendientes. Tiempo Unix en milisegundos. |

## Gestionar un turno detenido

Captura `AgentError` de `@agent-inside/core` y revisa `reason` y `limitReason`. Las excepciones de la aplicación se propagan por separado. [Elige cómo recuperar la operación](errors.md#when-a-turn-stops) antes de reintentar una escritura.

## async agent.restore()

`await agent.restore(threadId, { context, storage })` devuelve la [conversación guardada y el último resultado](../typescript/agent.md#retrieve-a-conversation). Proporciona `context` si las herramientas lo requieren.

Para restaurar una respuesta estructurada de `run` o `stream`, pasa su esquema de objeto en `output`. El esquema debe aceptar el JSON guardado sin modificar su valor. Una respuesta de texto sin formato, una respuesta anterior sin registro de salida estructurada o datos incompatibles provocan `thread_conflict`. Omite `output` para leer la respuesta guardada como texto. Esta opción solo afecta a las respuestas con estado `completed`.

## async agent.handle()

Atiende preguntas, decisiones y solicitudes de restauración desde un solo [endpoint HTTP autenticado](../examples/http.md).

`return agent.handle(request, { context, storage })` recibe una `request` de Fetch y devuelve una `Promise<Response>`.

Las opciones del anfitrión son `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` y `approvalTimeoutMs`, con los [mismos valores predeterminados que para una pregunta](#async-agentrun).

[Referencia de TypeScript](@agent-inside.core.md#createagent)
