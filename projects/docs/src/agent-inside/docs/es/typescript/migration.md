---
title: "Migración · TypeScript"
sourceRevision: 8d9c4cad89be9d863fb7979cfd95e3be08d5050b81e07c5ea7525d6a97c8410c
---

## Actualizar desde 0.5.0

Captura [`AgentError`](../guides/recovery.md#stopped-turns) de `@agent-inside/core`. Usa `reason` y `limitReason` para los turnos interrumpidos. Actualiza los clientes HTTP y SSE para distinguir `max_steps` de `limit`, leer el campo opcional `limitReason` y gestionar `error` en lugar de `failed` o una respuesta 500 vacía. Las [respuestas JSON](../guides/http.md#http-status-codes) para `limit` y `max_steps` ahora usan 422 en vez de 429. Elimina la espera progresiva automática para estas interrupciones. Los clientes de streaming siguen recibiendo un evento de error.

Sustituye `{ approve: id }` y `{ reject: id }` por `{ actionId: id, action: 'approve' }` y `{ actionId: id, action: 'reject' }`. Pasa el par de campos con almacenamiento delimitado y contexto a `agent.run` o a la función de acción.

Actualiza a la vez los [clientes HTTP](../guides/http.md) y los servidores. Envía `actionId` y `action` en el cuerpo de la solicitud. Los cuerpos de decisión antiguos devuelven HTTP 400. Las ofertas existentes conservan sus ID y su caducidad. La función de aprobación del anfitrión MCP sigue devolviendo un booleano.

## Actualizar desde 0.4.0

Sustituye `agent.thread()` por [llamadas al agente](agent.md#thread). Elimina `storage` de la creación del agente. En cada llamada, incluida `handle`, limita el almacenamiento al usuario autenticado y al recurso. Omítelo para una lectura puntual. Para continuar una conversación, incluso en memoria, proporciona almacenamiento y conserva el `threadId` devuelto.

| v0.4.0 | Versión actual |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Actualiza `@agent-inside/core` y `@agent-inside/mcp` a la vez. Sustituye `invoke` por una llamada directa a la herramienta. Para las comprobaciones de visibilidad que usaban `allowed`, reutiliza la política que pasas a `enabled` sin llamar a la herramienta. El SDK comprueba `enabled` en las llamadas directas, el chat y MCP. Revisa los nombres de las opciones de `run`, `handle` y `restore`. Las claves desconocidas como `token_budget` o `approvalTimeout` ahora generan excepciones. Usa `tokenBudget` y `approvalTimeoutMs`.

Usa el UUID generado por el SDK para preguntas de seguimiento. Si usas un ID personalizado, recupera los comprobantes o las escrituras inciertas mediante el SDK y luego inicia una conversación sin ID. Conserva en tu aplicación la correspondencia con su propio ID. [Comprueba las ofertas y escrituras existentes antes de redirigir el tráfico](../guides/recovery.md#switch-traffic-safely).

Comprueba los [límites de ID del almacenamiento y los sistemas posteriores](../guides/approval.md#upgrading-existing-integrations). Los nuevos ID de acción son cadenas opacas de 76 caracteres en la versión actual.

Para [HTTP](../guides/http.md), sustituye la decisión de tres campos por `actionId` y `action`. Lee `status` y `output` y gestiona el evento `error` de SSE. En los filtros del registro de turnos, sustituye `resume` por `approve` y `reject`.

## Gestionar resultados y fallos

Sustituye `finishReason` y `actionStatus` por [`result.status`](agent.md#async-run). Una respuesta devuelve `completed`, una escritura realizada devuelve `executed` y una oferta rechazada devuelve `rejected`. Lee el texto, las respuestas tipadas y las confirmaciones públicas en `output`. La recuperación de un hilo válido sin oferta ni comprobante actual devuelve `null`.

Consulta el [registro del turno](../guides/context.md#observing-calls) para ver los recuentos de tokens. Trata `outcome_unknown` como resultado y comprueba el servicio original antes de reintentar una escritura.

## Llamar directamente a las acciones

Los agentes ahora requieren un modelo. Sustituye las propuestas de formulario con nombre por [llamadas a la acción](approval.md#call-an-action-as-a-function). Las funciones de aprobación de MCP reciben directamente el resultado pendiente y el contexto de confianza. Proporciona una fábrica de almacenamiento limitada a ese solicitante.

Las funciones, los formularios y MCP ahora guardan una única acción bajo su ID de herramienta estable. Antes de actualizar, resuelve las ofertas pendientes de estas vías en el despliegue anterior o deja que caduquen. Usa ese despliegue para recuperar comprobantes antiguos. Contrasta las escrituras inciertas con el comprobante original antes de solicitar otro cambio. Para las ofertas nuevas de MCP, [recupera mediante la acción](mcp.md#recover-a-lost-reply) con la versión del servidor.

## Separar estimaciones y aprobación

Sustituye `previewInChat` por `preview`. Para las consultas de precio, registra una lectura que comparta la función de cálculo de precios y devuelva solo campos públicos. Verifica el acceso por separado. Inclúyela en MCP solo si esos clientes deben verla.

Las estimaciones siguen el flujo normal de lectura. Si hay acciones disponibles, tras una consulta el SDK también revisa cada respuesta generada para detectar afirmaciones falsas de que se completó una operación. El revisor puede pasar alguna por alto. Usa el comprobante de la acción completada para mostrar que el cambio se guardó.

Los hilos guardados comprueban los nombres de las herramientas autorizadas. Para conservar el catálogo, registra la lectura como `preview_<name>` con los mismos permisos. Si el significado no cambia, mantén el ID de herramienta de la acción y la versión del contrato.

## Leer las aprobaciones pendientes

Comprueba `result.status === 'pending'` tanto para la oferta inicial como si cambian las condiciones. Se han eliminado el motivo de finalización `interrupted` y las propiedades `result.interrupt` y `result.preview`. Lee `toolId`, `summary`, `changes`, `warnings` y `expiresAt` directamente del resultado. [Muestra la oferta y pide una decisión](approval.md#confirm-or-decline).

Actualiza los [clientes JSON y SSE](../guides/http.md#waiting-for-approval) y los filtros del registro para admitir `pending`. HTTP usa campos de nivel superior en camelCase.

## Trasladar la gestión de errores a la aplicación

Elimina `reconcile` de las definiciones de herramientas y de los filtros de registro. Captura las excepciones al llamar a la acción o a `agent.run()` para lecturas, vistas previas, comprobaciones de aprobación y escrituras. Guarda el ID del hilo y `actionId` antes de aprobar.

Los comprobantes del chat se siguen recuperando con el registro original. Si hay una reserva de ejecución guardada sin comprobante, `restore()` ahora devuelve `outcome_unknown` sin consultar el servicio. [Verifica la operación original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio. El SDK nunca reintenta esa escritura.

## Migrar las vistas previas directas

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview: false` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata. Una llamada inmediata a la función devuelve el resultado de negocio validado sin almacenar el hilo.

Descarta los hashes pendientes. [Llama a la función](approval.md#call-an-action-as-a-function) para mostrar una oferta nueva. Envía el `actionId` mostrado por la misma vía. Si cambian las condiciones, vuelve a pedir confirmación.

## Cambios desde 0.3.0

Asigna a cada acción que use `preview` un `id` estable, por ejemplo `tool({ ...options, id: 'booking.update' })`. Las lecturas pueden omitirlo. Todos los ID proporcionados deben ser únicos dentro de cada agente o servidor MCP. Conserva el nombre de herramienta actual.

Antes de desplegar, [comprueba las aprobaciones y escrituras pendientes](../guides/recovery.md#switch-traffic-safely). Si una oferta guardada o una escritura con ejecución reservada carece del ID de herramienta original, el SDK genera una excepción. Si se ha configurado el registro de turnos, indica `thread_conflict`. Antes de reintentar la escritura, consulta el servicio original con el ID de acción.

Revisa las transformaciones del esquema en las acciones de los agentes y MCP. Devuelve datos JSON simples, incluso si una transformación antes devolvía una instancia de clase.

## Actualizar de 0.2 a 0.3

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../guides/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

### Actualizar la aplicación

Actualiza el [SDK de Core](README.md) junto con los [paquetes de MCP o autenticación](mcp.md). Los SDK publicados incluyen el entorno de ejecución de Rust.

Elimina `kind: ToolKind.Read` de las lecturas. Proporciona `outputSchema` para el resultado público. Deja que TypeScript infiera el mapa de herramientas para que pueda comprobar los argumentos de las acciones y el almacenamiento necesario. En NestJS, monta el [manejador HTTP](../guides/http.md) en la ruta autenticada existente.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo actuales. Cambia la conexión antes de iniciar una conversación.

Sustituye `openAICompatible` de `@agent-inside/core/provider`. Instala `@ai-sdk/openai`, importa `createOpenAI` de `@ai-sdk/openai` y pasa `createOpenAI({ baseURL, apiKey }).chat(id)` como [modelo](models.md).

### Migrar una escritura aprobada

Registra los cambios junto con las lecturas en `tools`. Cada acción del agente necesita una vista previa. Configura la `version` del contrato en el agente y pasa almacenamiento persistente mediante `storage` en cada llamada. Mantén explícita la [aprobación humana](../guides/approval.md).

Elimina `kind: ToolKind.Action` y `approval`. Cuando `result.status === 'pending'`, usa `result.actionId` para la decisión. En la ejecución, `actionId` sustituye a `idempotencyKey`. Al confirmar la escritura, usa `revision` en lugar de `expectedVersion`.

[Vuelve a abrir el hilo](approval.md#confirm-or-decline) para confirmar o recuperar un cambio. Nunca reutilices una decisión de 0.2 para una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decisionModel(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Manejadores HTTP de chat y reanudación | [Un único endpoint autenticado](../guides/http.md) para preguntas, decisiones y recuperación. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](inputs.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Los [hilos](agent.md#thread) conservan una parte limitada del diálogo reciente sin resúmenes automáticos. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Paquete de trazas dedicado | Función de progreso y consumo de tokens declarado. Sin exportador integrado. |
| Ejemplos de frameworks y despliegue | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) y casos ejecutables de servicios, HTTP, SQL y MCP en [test](../../test) y el [Playground](../../playground). |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
