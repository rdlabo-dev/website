---
title: "Migración · Python"
sourceRevision: 5f8cde6ac1978223b1f6545863f80e02a29eada2c9dfd71ba444f66fc0f170d1
---

## Actualizar desde 0.5.0

Captura [`AgentError`](../guides/recovery.md#stopped-turns) de `agent_inside`. Usa `reason` y `limit_reason` para los turnos interrumpidos. Actualiza los clientes HTTP y SSE para distinguir `max_steps` de `limit`, leer el campo opcional `limitReason` y gestionar `error` en lugar de `failed` o una respuesta 500 vacía. Las [respuestas JSON](../guides/http.md#http-status-codes) para `limit` y `max_steps` ahora usan 422 en vez de 429. Elimina la espera progresiva automática para estas interrupciones. Los clientes de streaming siguen recibiendo un evento de error.

Sustituye las tuplas de archivos por [diccionarios de adjuntos](inputs.md#files) en las llamadas y los proveedores personalizados. Usa `result.status` para acotar la unión `Result` antes de leer los campos de la oferta. Elimina la construcción directa y las comprobaciones con `isinstance(value, Result)`. Incluye una cadena de documentación no vacía en cada herramienta registrada con un agente o MCP. Si usas alias de validación, proporciona una cadena única por entrada.

Sustituye `approve=key` y `reject=key` por `action_id=key, action="approve"` y `action_id=key, action="reject"`. Pasa el par de campos con almacenamiento delimitado y contexto a `agent.run` o a la función de acción. Cambia el nombre de los parámetros de negocio llamados `action` en herramientas de cambio. Usa un alias de Pydantic para mantener el nombre en el protocolo.

Actualiza a la vez los [clientes HTTP](../guides/http.md) y los servidores. Envía `actionId` y `action` en el cuerpo de la solicitud. Los cuerpos de decisión antiguos devuelven HTTP 400. Las ofertas existentes conservan sus ID y su caducidad. La función de aprobación del anfitrión MCP sigue devolviendo un booleano.

## Actualizar desde 0.4.0

Sustituye `agent.thread()` por [llamadas al agente](agent.md#thread). Elimina `storage` de la creación del agente. En cada llamada, incluida `handle`, limita el almacenamiento al usuario autenticado y al recurso. Omítelo para una lectura puntual. Para continuar una conversación, incluso en memoria, proporciona almacenamiento y conserva el `thread_id` devuelto.

| v0.4.0 | Versión actual |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

Usa await en cada llamada. Configura `token_budget` y `approval_timeout_ms` para limitar cada llamada.

Usa el UUID generado por el SDK para preguntas de seguimiento. Si usas un ID personalizado, recupera los comprobantes o las escrituras inciertas mediante el SDK y luego inicia una conversación sin ID. Conserva en tu aplicación la correspondencia con su propio ID. [Comprueba las ofertas y escrituras existentes antes de redirigir el tráfico](../guides/recovery.md#switch-traffic-safely).

Comprueba los [límites de ID del almacenamiento y los sistemas posteriores](../guides/approval.md#upgrading-existing-integrations). Los nuevos ID de acción son cadenas opacas de 76 caracteres en la versión actual.

Para [HTTP](../guides/http.md), sustituye la decisión de tres campos por `actionId` y `action`. Lee `status` y `output` y gestiona el evento `error` de SSE. En los filtros del registro de turnos, sustituye `resume` por `approve` y `reject`.

## Gestionar resultados y fallos

Sustituye `finish_reason` y `action_status` por [`result.status`](agent.md#async-run). Una respuesta devuelve `completed`, una escritura realizada devuelve `executed` y una oferta rechazada devuelve `rejected`. Lee el texto, las respuestas tipadas y las confirmaciones públicas en `output`. La recuperación de un hilo válido sin oferta ni comprobante actual devuelve `None`.

Consulta el [registro del turno](../guides/context.md#observing-calls) para ver los recuentos de tokens. Trata `outcome_unknown` como resultado y comprueba el servicio original antes de reintentar una escritura.

## Llamar directamente a las acciones

Los agentes ahora requieren un modelo. Sustituye las propuestas de formulario con nombre por [llamadas a la acción](approval.md#call-an-action-as-a-function). Las funciones de aprobación de MCP reciben directamente el resultado pendiente y el contexto de confianza. Proporciona una fábrica de almacenamiento limitada a ese solicitante.

Las funciones, los formularios y MCP ahora guardan una única acción bajo su ID de herramienta estable. Antes de actualizar, resuelve las ofertas pendientes de estas vías en el despliegue anterior o deja que caduquen. Usa ese despliegue para recuperar comprobantes antiguos. Contrasta las escrituras inciertas con el comprobante original antes de solicitar otro cambio. Para las ofertas nuevas de MCP, [recupera mediante la acción](mcp.md#recover-a-lost-reply) con la versión del servidor.

## Separar estimaciones y aprobación

Sustituye `preview_in_chat` por `preview`. Para las consultas de precio, registra una lectura que comparta la función de cálculo de precios y devuelva solo campos públicos. Verifica el acceso por separado. Inclúyela en MCP solo si esos clientes deben verla.

Las estimaciones siguen el flujo normal de lectura. Si hay acciones disponibles, tras una consulta el SDK también revisa cada respuesta generada para detectar afirmaciones falsas de que se completó una operación. El revisor puede pasar alguna por alto. Usa el comprobante de la acción completada para mostrar que el cambio se guardó.

Los hilos guardados comprueban los nombres de las herramientas autorizadas. Para conservar el catálogo, registra la lectura como `preview_<name>` con los mismos permisos. Si el significado no cambia, mantén el ID de herramienta de la acción y la versión del contrato.

## Leer las aprobaciones pendientes

Comprueba `result.status == "pending"` tanto para la oferta inicial como si cambian las condiciones. Se han eliminado el motivo de finalización `interrupted` y las propiedades `result.interrupt` y `result.preview`. Lee `tool_id`, `summary`, `changes`, `warnings` y `expires_at` directamente del resultado. [Muestra la oferta y pide una decisión](approval.md#confirm-or-decline).

Actualiza los [clientes JSON y SSE](../guides/http.md#waiting-for-approval) y los filtros del registro para admitir `pending`. HTTP usa campos de nivel superior en camelCase.

## Trasladar la gestión de errores a la aplicación

Elimina `reconcile` de las definiciones de herramientas y de los filtros de registro. Captura las excepciones al llamar a la acción o a `agent.run()` para lecturas, vistas previas, comprobaciones de aprobación y escrituras. Guarda el ID del hilo y `action_id` antes de aprobar.

Los comprobantes del chat se siguen recuperando con el registro original. Si hay una reserva de ejecución guardada sin comprobante, `restore()` ahora devuelve `outcome_unknown` sin consultar el servicio. [Verifica la operación original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio. El SDK nunca reintenta esa escritura.

## Migrar las vistas previas directas

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview=False` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata. Una llamada inmediata a la función devuelve el resultado de negocio validado sin almacenar el hilo.

Descarta los hashes pendientes. [Llama a la función](approval.md#call-an-action-as-a-function) para mostrar una oferta nueva. Envía el `action_id` mostrado por la misma vía. Si cambian las condiciones, vuelve a pedir confirmación.

## Cambios desde 0.3.0

Asigna a cada acción que use `preview` un `id` estable, por ejemplo `@tool(id="booking.update", preview=quote)`. Las lecturas pueden omitirlo. Todos los ID proporcionados deben ser únicos dentro de cada agente o servidor MCP. Conserva el nombre de herramienta actual.

Antes de desplegar, [comprueba las aprobaciones y escrituras pendientes](../guides/recovery.md#switch-traffic-safely). Si una oferta guardada o una escritura con ejecución reservada carece del ID de herramienta original, el SDK genera una excepción. Si se ha configurado el registro de turnos, indica `thread_conflict`. Antes de reintentar la escritura, consulta el servicio original con el ID de acción.

Las entradas de las herramientas ahora validan también los valores predeterminados. Por ejemplo, usa `guests: int = 2` en lugar de `guests: int = "2"`.

Revisa las restricciones, los validadores y los serializadores de `Annotated` de Pydantic. Las llamadas directas usan nombres de parámetros. Los agentes y MCP usan alias de entrada y reciben resultados serializados.

## Actualizar de 0.2 a 0.3

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../guides/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

### Actualizar la aplicación

Actualiza [agent-inside](README.md) con el [extra de MCP](mcp.md) si lo necesitas. El paquete wheel incluye el entorno de ejecución de Rust.

Decora las consultas tipadas con `@tool()`. Conserva la cadena de documentación y la anotación del tipo de retorno. Pasa las funciones decoradas a `Agent(model, tools=[...])`.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo actuales. Cambia la conexión antes de iniciar una conversación.

Sustituye el extra `agent-inside[chat]` por `agent-inside` y `openai`. Sustituye `openai_compatible` por `create_openai` de `agent_inside.providers`. Configura un cliente `AsyncOpenAI` con `base_url` y `api_key` y pasa `create_openai(client)(model_id)` como [modelo](models.md).

### Migrar una escritura aprobada

Registra los cambios junto con las lecturas en `tools`. Cada acción del agente necesita una vista previa. Configura la `version` del contrato en el agente y pasa almacenamiento persistente mediante `storage` en cada llamada. Mantén explícita la [aprobación humana](../guides/approval.md).

Sustituye `actions` y `contract_version` por `tools` y `version`. Sustituye `operation` y `journal` de cada ejecución por un hilo guardado. Acepta `context`, `revision` (antes `expected_version`) y `action_id` solo como argumentos por nombre. Usa `action_id` para evitar escrituras duplicadas y localizar el comprobante.

[Vuelve a abrir el hilo](approval.md#confirm-or-decline) para confirmar o recuperar un cambio. Nunca reutilices una decisión de 0.2 para una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decision_model(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Manejadores HTTP de chat y reanudación | [Un único endpoint autenticado](../guides/http.md) para preguntas, decisiones y recuperación. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](inputs.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Los [hilos](agent.md#thread) conservan una parte limitada del diálogo reciente sin resúmenes automáticos. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Trazas | Usa `on_progress` y el consumo de tokens declarado. Sin exportador integrado. |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
