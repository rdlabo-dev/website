---
title: "Guía de migración (Python)"
sourceRevision: a5274955a41aacf2024ed85c6f1697a474aea331ed416895009e31e530f1ff4c
---

**¿Actualizas desde una versión con revisión por parte del modelo?** [Elimina la configuración del revisor](../reference/python-models.md#migrate-from-model-review) y comprueba cómo confirma los cambios tu aplicación. Si configuras tres niveles de modelos, puedes usar un `router` independiente para clasificar las preguntas.

Empieza por la versión instalada. Si guardas hilos, revisa los cambios de formato antes de cambiar de entorno.

## Migrar desde 0.7.x

En las acciones, [comprueba la revisión aprobada junto con `action_id`](../migration.md#check-approval-separately-from-the-operation-id), [lanza `VersionConflictError` antes de escribir con una revisión obsoleta](../migration.md#report-a-stale-revision-before-writing) y [usa cadenas para los ID grandes](../migration.md#preserve-numeric-action-inputs).

Las propuestas de acción directas ahora usan la validación de JSON, incluso al aprobar una propuesta guardada. Por ejemplo, un parámetro `date | str` puede recibir un valor de tipo `date` si se le pasa una cadena de fecha ISO. Las lecturas directas y las llamadas inmediatas con `preview=False` siguen usando la validación de Python. Si esto altera el comportamiento de tu acción, resuelve las propuestas pendientes con el SDK anterior y cambia la versión del contrato de la herramienta antes de actualizar.

Si solo necesitas el resultado final, sigue usando `agent.run()`. El SDK ya no acepta `on_progress`. Para mostrar el progreso, [recorre los eventos de `agent.stream()`](agent.md#track-the-agent-loop) y espera a `streamed.result` para obtener el resultado del mismo turno.

En los [flujos de eventos HTTP](../reference/http.md#streaming), lee `stage` y el campo opcional `description` del objeto JSON de cada evento `progress`. Hasta que se actualicen todos los servidores, admite también una cadena simple para indicar la etapa. Las nuevas etapas `tool` y `preview` indican la selección de la herramienta y la preparación de la propuesta. Los clientes que solo muestran respuestas finales pueden ignorar `text` y `reset`.

Configura las herramientas, el modelo y la versión al crear `Agent`. Usa `enabled` para cambiar la disponibilidad en cada llamada. Si usas un modelo personalizado, implementa `generate` tanto para `run()` como para `stream()`. El agente ya no usa el método `generate_stream` de un modelo personalizado.

Ahora `restore()` devuelve en `output` la última respuesta completada incluso cuando la pregunta y la respuesta superan el límite del historial. Al guardar una respuesta estructurada, el SDK registra su formato en el estado opaco del hilo. Actualiza todos los componentes que lean ese almacén antes de guardar respuestas estructuradas. Los SDK anteriores pueden rechazar esos hilos.

## Migrar desde 0.6.x

### Continuar conversaciones con un ID de hilo

Elimina los pares de preguntas y respuestas que tu aplicación pase a `agent.run()`. El SDK ahora lee el historial únicamente del hilo guardado.

- Para [continuar una conversación](agent.md#run-the-agent), pasa `storage` desde el primer turno. En cada seguimiento, pasa el `thread_id` devuelto con el mismo almacenamiento.
- Para [información temporal](agent.md#give-the-model-information-from-your-app) como el número de personas seleccionado en pantalla, pasa `ephemeral` en los turnos que la necesiten.

El SDK no importa transcripciones de otros servicios de chat. Guarda esos mensajes en tu aplicación e inicia un hilo para los intercambios nuevos.

### Separar las instantáneas antiguas y nuevas

Usa el SDK anterior y el almacenamiento original para resolver propuestas pendientes y comprobar escrituras de resultado desconocido. Guarda los hilos nuevos en otro espacio de nombres. El nuevo SDK no lee instantáneas antiguas, incluso sin resumen. Consulta [cómo cambiar de entorno y volver atrás](../migration.md#incompatible-storage-formats).

### Actualizar el almacenamiento personalizado

El [protocolo `ThreadStorage`](../reference/python-storage.md#load-and-save) ahora tiene dos métodos asíncronos, `load` y `save`. Los adaptadores integrados ya implementan ambos.

| Comportamiento en 0.6.1 | Cambios |
| --- | --- |
| `with_lock` | El SDK ya no llama a este método. Gestiona las actualizaciones simultáneas en `save`. |
| `load(key)` devolvía un hilo existente como cadena | `load(thread_id)` devuelve un `Thread` o `None` si no existe. |
| `save(key, data)` sustituía una cadena | `save(thread_id, thread, added)` comprueba la versión y confirma la siguiente de forma atómica. |
| El SDK añadía un prefijo a las claves por defecto | El almacenamiento personalizado recibe el ID del hilo intacto. Limita el acceso al usuario y al recurso autorizados en el adaptador. |

Sustituye también el gestor de contexto de fila de 0.6.0 por estos dos métodos.

Para la versión 0, crea el hilo solo si no existe. En las demás, exige que la versión coincida. Confirma `version + 1` y devuelve `True` si se guarda correctamente. Devuelve `False` únicamente en caso de conflicto. Lanza una excepción si falla el almacenamiento.

### Comprobar los resultados recuperados

Recuperar un chat devuelve `history` y el último resultado guardado, incluso con agentes de solo lectura. Comprueba que `status` sea `None` cuando no haya resultado actual. Restaurar una herramienta independiente sigue devolviendo `None` para hilos válidos sin operación actual. La [recuperación HTTP](../reference/http.md#requests) devuelve mensajes anteriores en JSON y SSE. Revisa el acceso a conversaciones, la caché y los registros antes de migrar.

Las [conversaciones largas](../reference/context.md#long-conversations) pueden requerir llamadas adicionales al modelo para comprimir el historial.

## Migrar desde 0.5.0

### Gestionar un turno interrumpido

Captura [`AgentError`](../reference/errors.md#when-a-turn-stops) de `agent_inside` y examina `reason` y `limit_reason`. En clientes HTTP y SSE, distingue `max_steps` de `limit`, lee el campo opcional `limitReason` y gestiona `error` en vez de esperar `failed` o un 500 vacío. El [estado de la respuesta JSON](../reference/http.md#http-status-codes) para `limit` y `max_steps` pasó de 429 a 422. Elimina la espera progresiva automática para estas interrupciones. Los clientes de streaming siguen recibiendo eventos de error.

### Actualizar adjuntos y anotaciones de herramientas

Sustituye las tuplas de archivos por [diccionarios de adjuntos](agent.md#attach-images-and-pdfs) en las llamadas y los proveedores personalizados. Acota la unión `Result` mediante `result.status` antes de leer los campos de la propuesta. Elimina la instanciación directa y las comprobaciones `isinstance(value, Result)`. Incluye una cadena de documentación no vacía en cada herramienta registrada con un agente o MCP. Usa una cadena única para cada alias de validación de entrada.

### Enviar la decisión con el ID de acción

Sustituye `approve=key` por `action_id=key, action="approve"` y `reject=key` por `action_id=key, action="reject"`. Renombra los parámetros de negocio llamados `action` en las herramientas que realizan cambios. Un alias de Pydantic permite conservar el nombre en el protocolo.
Incluye almacenamiento delimitado y contexto al llamar a `agent.run` o a la función de acción.

### Actualizar juntos el cliente y el servidor HTTP

Actualiza ambos lados del [endpoint HTTP](../examples/http.md) en un solo despliegue. Envía `actionId` y `action` en el cuerpo. Las decisiones antiguas devuelven HTTP 400. Las funciones de retorno del anfitrión MCP siguen devolviendo un booleano.

## Migrar desde 0.4.0

### Sustituir métodos de hilo por llamadas al agente

Sustituye `agent.thread()` por [llamadas al agente](agent.md#run-the-agent). Quita `storage` de la creación del agente y pasa almacenamiento limitado al usuario autenticado y al recurso en cada llamada, incluida `handle`. Solo puedes omitir `storage` en una consulta puntual sin acciones registradas. Con acciones, todas las llamadas necesitan almacenamiento, incluidas las consultas. Para continuar la conversación incluso en memoria, pasa almacenamiento y conserva el `thread_id` devuelto.

| v0.4.0 | SDK actual |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

Usa `await` en cada llamada. Fija límites por llamada con `token_budget` y `approval_timeout_ms`.

### Comprobar ID guardados y solicitudes HTTP

Usa UUID generados por el SDK al continuar la conversación. Si usabas ID personalizados, revisa comprobantes y escrituras inciertas en el entorno anterior e inicia una conversación sin ID. Tu aplicación mantiene la correspondencia con sus propios ID.

Trata los ID de acción como cadenas opacas. Actualmente tienen 76 caracteres. Usa columnas de texto para claves de idempotencia e ID de comprobante y revisa los límites de longitud de los sistemas posteriores. Actualiza todos los procesos capaces de reanudar hilos antes de cambiar los plazos de aprobación. Las versiones anteriores podrían rechazar el campo de duración.

Para [HTTP](../examples/http.md), sustituye los tres campos de decisión por `actionId` y `action`. Lee `status` y `output` y gestiona eventos SSE `error`. En los filtros de turnos sustituye `resume` por `approve` y `reject`.

## Actualizar tu aplicación

Revisa cada uso de una API anterior en tu aplicación.

### Gestionar resultados y fallos

Sustituye `finish_reason` y `action_status` por [`result.status`](../reference/python-agent.md#async-agentrun). Una respuesta devuelve `completed`, una escritura completada devuelve `executed` y una propuesta rechazada devuelve `rejected`. Lee el texto, las respuestas tipadas y los mensajes públicos de confirmación en `output`.

Consulta los recuentos de tokens en los [registros de turnos](../reference/logging.md). Trata `outcome_unknown` como resultado y verifica el servicio original antes de reintentar la escritura.

### Llamar directamente a las acciones

Los agentes ahora requieren un modelo. Sustituye las propuestas de formulario que eligen una acción por nombre por una [llamada directa a la acción](approval.md#test-what-happens-when-the-price-changes). Las funciones de aprobación de MCP reciben directamente el resultado pendiente y el contexto de confianza. Proporciona una fábrica de almacenamiento limitada al solicitante.

Las llamadas a funciones, los formularios y MCP guardan una única acción bajo un ID de herramienta estable. Para [recuperar una propuesta nueva de MCP mediante la acción](../examples/python-mcp.md#recover-a-missed-response), pasa la versión del servidor.

### Separar presupuestos y aprobación

Sustituye `preview_in_chat` por `preview`. Para preguntas sobre precios, registra una consulta que reutilice el cálculo y devuelva solo campos públicos. Comprueba el acceso por separado. Regístrala en MCP solo si los clientes la necesitan.

Trata una solicitud de precio como una consulta normal. Muestra un cambio como guardado solo cuando el servicio devuelva un comprobante.

Comprueba los nombres de herramienta autorizados en hilos guardados. Para conservar la lista, registra la consulta como `preview_<name>` con los mismos permisos. Mantén el ID de herramienta y la versión del contrato si el significado de la operación no cambia.

### Leer propuestas pendientes

Comprueba `result.status == "pending"` en la primera solicitud y cuando cambien las condiciones. El SDK eliminó el motivo de finalización `interrupted`, `result.interrupt` y `result.preview`. Lee `tool_id`, `summary`, `changes`, `warnings` y `expires_at` del resultado y luego [muestra la propuesta y pide una decisión](approval.md#approve-or-reject).

Actualiza los [clientes JSON y SSE](../reference/http.md#pending-approval) y filtros de registros para procesar `pending`. HTTP usa campos de nivel superior en camelCase.

### Gestionar errores en tu aplicación

Elimina `reconcile` de las definiciones de herramientas y los filtros de registros. Captura excepciones de consultas, vistas previas, comprobaciones de aprobación y escrituras al llamar a la acción o a `agent.run()`. Guarda el ID del hilo y `action_id` antes de aprobar.

Con instantáneas compatibles, usa el registro original de herramientas para recuperar comprobantes del chat. Si solo se guardó la reserva de ejecución de una escritura, `restore()` devuelve `outcome_unknown` sin consultar el servicio. [Verifica la operación original](../reference/errors.md#when-the-outcome-is-unknown) antes de proponer otro cambio. El SDK no reintentará la escritura.

### Migrar vistas previas directas

Las acciones requieren aprobación por defecto. Pasa `storage` con el ámbito adecuado a la función o al agente. Solo el código de confianza del anfitrión puede establecer `preview=False` cuando la aplicación permite la ejecución inmediata. Una llamada inmediata devuelve el resultado de negocio validado sin guardarlo en un hilo.

Descarta los hashes pendientes. [Llama a la función](approval.md#test-what-happens-when-the-price-changes) para mostrar otra propuesta. Envía el `action_id` mostrado por el mismo canal. Si cambian las condiciones, pide otra decisión.

## Cambios desde 0.3.0

### Identificar acciones entre despliegues

A cada acción con `preview` asígnale un `id` estable como `@tool(id="booking.update", preview=quote)`. Las consultas pueden omitirlo. Los ID deben ser únicos por agente o servidor MCP. Conserva los nombres de herramientas existentes.

### Revisar las escrituras pendientes antes de desplegar

[Verifica las aprobaciones y escrituras pendientes](../migration.md#switch-environments-safely) antes de desplegar. Si una propuesta guardada o una escritura con ejecución reservada carece del ID de herramienta original, el SDK genera una excepción y registra `thread_conflict` si hay un registrador configurado. Comprueba el servicio original por ID de acción antes de reintentar.

### Comprobar la validación de entradas

El SDK también valida los valores predeterminados de entrada de las herramientas. Por ejemplo, cambia `guests: int = "2"` por `guests: int = 2`.
Revisa las restricciones, validadores y serializadores de `Annotated` de Pydantic. Las llamadas directas usan nombres de parámetros. Los agentes y MCP usan alias de entrada y reciben resultados serializados.

## Migrar de 0.2 a 0.3

Antes de migrar desde 0.2, [resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../migration.md#switch-environments-safely).

### Actualizar la aplicación

Actualiza [agent-inside](README.md) y añade el [extra de MCP](../examples/python-mcp.md) si hace falta. El paquete wheel incluye el entorno de ejecución de Rust.

Decora las consultas tipadas con `@tool()` y conserva la cadena de documentación y la anotación del tipo de retorno. Pasa las funciones decoradas a `Agent(model, tools=[...])`.

Para MCP, define `enabled` explícitamente y vuelve a comprobar los permisos en el servicio de negocio. Antes de cambiar de emisor, retira el endpoint antiguo y revoca las autorizaciones y tokens que ya no uses. Obtén otra autorización para el recurso nuevo.

### Migrar el enrutamiento de modelos

La versión 0.3 eliminó el enrutamiento automático. En el SDK actual, pasa [tres modelos](agent.md#route-questions-by-difficulty) a `model` para enrutar cada pregunta.
El SDK clasifica las preguntas con `routine.generate` y usa el modelo elegido para proponer llamadas o responder. Elimina el antiguo argumento `tier` de los adaptadores personalizados.

### Conservar el endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo. Actualiza la conexión antes de iniciar una conversación.

Sustituye `agent-inside[chat]` por `agent-inside` y `openai`. Sustituye `openai_compatible` por `create_openai` de `agent_inside.providers`. Configura `base_url` y `api_key` en `AsyncOpenAI` y pasa `create_openai(client)(model_id)` como [modelo](agent.md#choose-a-model-for-the-task).

### Migrar escrituras que requieren aprobación

Registra los cambios junto con las consultas en `tools`. Cada acción del agente requiere vista previa. Configura la `version` del contrato en el agente y pasa `storage` persistente en cada llamada. Obtén la [aprobación explícita del usuario](approval.md).

Sustituye `actions` y `contract_version` por `tools` y `version`. Usa un hilo guardado en lugar de `operation` y `journal` por ejecución. Acepta `context`, `revision` (antes `expected_version`) y `action_id` solo como argumentos con nombre. Usa `action_id` para evitar escrituras duplicadas y buscar comprobantes.

[Reabre el hilo](approval.md#approve-or-reject) para verificar o recuperar el cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Comportamiento anterior | Comportamiento en 0.3 |
| --- | --- |
| Manejadores HTTP separados para chat y reanudación | [Un endpoint autenticado](../examples/http.md) gestiona preguntas, decisiones y recuperación. |
| Autenticación o almacenamiento independiente de tokens personales | Reutiliza la identidad verificada o el emisor OAuth del anfitrión sin gestionar tokens aparte. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](agent.md#attach-images-and-pdfs) por turno y limita las cargas en la aplicación. |
| Conversaciones largas | Los [hilos](agent.md#run-the-agent) conservan un número limitado de intercambios recientes sin resumen automático. |
| Paginación automática de resultados | Devuelve una página cada vez desde el servicio de negocio y declara un cursor en la herramienta. |
| Trazas | Usa los eventos de progreso `agent.stream()` y los recuentos de tokens declarados. No se incluye exportador. |

Para integraciones antiguas, consulta el [código de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
