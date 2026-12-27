---
title: "Guía de migración (TypeScript)"
sourceRevision: 9cee3ee919ad0afc51f7d108550ca43ef64d92b59bd4ae7758b5d9a4c209b1e5
---

**¿Actualizas desde una versión con revisión por parte del modelo?** [Elimina la configuración del revisor](../reference/typescript-models.md#migrate-from-model-review) y comprueba cómo confirma los cambios tu aplicación. Si configuras tres niveles de modelos, puedes usar un `router` independiente para clasificar las preguntas.

Antes de actualizar el SDK o modificar el contrato de una herramienta, revisa los [pasos de migración comunes](../migration.md#switch-environments-safely) para operaciones pendientes y almacenamiento. Esta guía cubre los cambios en el código de TypeScript y en los formatos de datos según la versión de partida.

Comprueba la versión instalada desde el directorio de tu aplicación.

```sh
npm ls @agent-inside/core @agent-inside/mcp
```

Empieza por tu versión en la tabla y sigue hacia abajo. Por ejemplo, si usas 0.5.0, actualiza el envío de decisiones y revisa después los cambios de almacenamiento y recuperación de 0.6.x.

| Versión instalada | Cambio principal | Qué comprobar |
| --- | --- | --- |
| [0.2](#migrate-from-02-to-03) | Registro de herramientas y aprobación | Las aprobaciones antiguas nunca se aplican a propuestas nuevas |
| [0.3.0](#changes-since-030) | Identidad de la acción | Las operaciones guardadas siguen siendo identificables tras el despliegue |
| [0.4.0](#migrate-from-040) | Continuar y restaurar conversaciones | Puedes reabrir la conversación original por ID de hilo |
| [0.5.0](#migrate-from-050) | Envío de decisiones y gestión de errores | Envías el ID de la propuesta que vio el usuario |
| [0.6.x](#migrate-from-06x) | Almacenamiento e historial | Los almacenes están separados y al restaurar solo se muestra una vez la última respuesta |
| [0.7.x](#migrate-from-07x) | Comprobaciones de acciones y progreso en tiempo real | Verifica las aprobaciones y las revisiones obsoletas y espera el resultado final |

Tras revisar los cambios de tu versión, [actualiza tu aplicación](#update-your-app) y [verifica la migración](#verify-the-migration) con una reserva de prueba.

## Migrar desde 0.7.x

En las acciones, [comprueba la revisión aprobada junto con `actionId`](../migration.md#check-approval-separately-from-the-operation-id), [lanza `VersionConflictError` antes de escribir con una revisión obsoleta](../migration.md#report-a-stale-revision-before-writing) y [usa cadenas para los ID grandes](../migration.md#preserve-numeric-action-inputs).

Si solo necesitas el resultado final, sigue usando `agent.run()`. El SDK ya no acepta `onProgress`. Para mostrar el progreso, [recorre los eventos de `agent.stream()`](agent.md#track-the-agent-loop) y espera a `streamed.result` para obtener el resultado del mismo turno.

En los [flujos de eventos HTTP](../reference/http.md#streaming), lee `stage` y el campo opcional `description` del objeto JSON de cada evento `progress`. Hasta que se actualicen todos los servidores, admite también una cadena simple para indicar la etapa. Las nuevas etapas `tool` y `preview` indican la selección de la herramienta y la preparación de la propuesta. Los clientes que solo muestran respuestas finales pueden ignorar `text` y `reset`.

Al mostrar el historial de `agent.restore()`, lee directamente los campos `role` y `content` de cada mensaje. Los demás campos pueden contener cualquier valor JSON o no estar presentes. Si el código espera `Record<string, string>[]`, usa `history.map(({ role, content }) => ({ role, content }))`. En los datos de prueba, usa `Restored['history'][number]` como tipo de mensaje.

Los modelos sin transmisión deben implementar solo `doGenerate`. Si `doStream` lanza una excepción, el SDK termina el turno sin enviar otra solicitud.

Ahora `restore()` devuelve en `output` la última respuesta completada incluso cuando la pregunta y la respuesta superan el límite del historial. Al guardar una respuesta estructurada, el SDK registra su formato en el estado opaco del hilo. Actualiza todos los componentes que lean ese almacén antes de guardar respuestas estructuradas. Los SDK anteriores pueden rechazar esos hilos.

## Migrar desde 0.6.x

### Continuar conversaciones con un ID de hilo

Elimina los pares de preguntas y respuestas que tu aplicación pase a `agent.run()`. El SDK ahora lee el historial únicamente del hilo guardado.

- Para [continuar una conversación](agent.md#run-the-agent), pasa `storage` desde el primer turno. En cada seguimiento, pasa el `threadId` devuelto con el mismo almacenamiento.
- Para [información temporal](agent.md#give-the-model-information-from-your-app) como el número de personas seleccionado en pantalla, pasa `ephemeral` en los turnos que la necesiten.

El SDK no importa transcripciones de otros servicios de chat. Guarda esos mensajes en tu aplicación e inicia un hilo para los intercambios nuevos.

### Separar las instantáneas antiguas y nuevas

El SDK actual no puede leer instantáneas de 0.6.x ni siquiera sin resumen. Recrear una propuesta anterior en el entorno nuevo podría modificar dos veces la misma reserva. Comprueba la operación original con el SDK anterior y su almacén original.

### Actualizar el almacenamiento personalizado

La [interfaz `ThreadStorage`](../reference/typescript-storage.md#load-and-save) ahora tiene dos métodos asíncronos, `load` y `save`. Los adaptadores integrados ya implementan ambos.

| Comportamiento en 0.6.1 | Cambios |
| --- | --- |
| `withLock` | El SDK ya no llama a este método. Gestiona las actualizaciones simultáneas en `save`. |
| `load(key)` devolvía un hilo existente como cadena | `load(id)` devuelve un `Thread` o `undefined` si no existe. |
| `save(key, data)` sustituía una cadena | `save(id, thread, added)` comprueba la versión y confirma la siguiente de forma atómica. |
| El SDK añadía un prefijo a las claves por defecto | El almacenamiento personalizado recibe el ID del hilo intacto. Limita el acceso al usuario y al recurso autorizados en el adaptador. |

En 0.6.0 el SDK pasaba el ID intacto al mismo adaptador basado en cadenas.

Para la versión 0, crea el hilo solo si no existe. En las demás, exige que la versión coincida. Confirma `version + 1` y devuelve `true` si se guarda correctamente. Devuelve `false` solo en caso de conflicto. Lanza una excepción si falla el almacenamiento.

### Comprobar los resultados recuperados

Reabre la pantalla de reservas y verifica que la última respuesta aparezca solo una vez. La respuesta recuperada más reciente podría ser ya el último mensaje del historial.

| Cómo restauras | Qué mostrar |
| --- | --- |
| `agent.restore()` | Muestra la conversación a partir de `history`. Si no hay resultado actual, `status` es `null`. |
| Método `restore()` de una acción | Un hilo válido sin operación actual devuelve `null`. |
| [Recuperación HTTP](../reference/http.md#requests) | JSON y SSE incluyen el historial. Verifica permisos y revisa dónde pueden conservarlo la caché y los registros. |

Las [conversaciones largas](../reference/context.md#long-conversations) pueden requerir llamadas adicionales al modelo para comprimir el historial.

## Migrar desde 0.5.0

### Gestionar un turno interrumpido

| Interfaz | Cómo gestionar una interrupción |
| --- | --- |
| TypeScript | Captura [`AgentError`](../reference/errors.md#when-a-turn-stops) y revisa `reason` y `limitReason` |
| HTTP JSON | Lee `error` en vez de esperar `failed` o una respuesta 500 vacía |
| SSE | Lee el motivo en el evento `error` |

El [código de estado HTTP](../reference/http.md#http-status-codes) de `max_steps` y `limit` pasó de 429 a 422. Elimina los reintentos automáticos con espera progresiva para estos casos. Para `max_steps`, acota la pregunta. Para `limit`, comprueba si existe `limitReason` y revisa el tamaño de entrada o el presupuesto de tokens.

### Enviar la decisión con el ID de acción

Envía el ID de la propuesta vista y la decisión del usuario en campos separados. Si un cambio de precio genera otra propuesta, muéstrala y pide otra decisión para ese ID.

| Decisión | Formato anterior | Formato actual |
| --- | --- | --- |
| Aprobar | `{ approve: id }` | `{ actionId: id, action: 'approve' }` |
| Rechazar | `{ reject: id }` | `{ actionId: id, action: 'reject' }` |

Al llamar a `agent.run()` o a una función de acción, incluye `context` y `storage` en el mismo objeto. Limita el almacenamiento al usuario y la reserva.

### Actualizar juntos el cliente y el servidor HTTP

Actualiza ambos lados del [endpoint HTTP](../examples/http.md) en un solo despliegue. Envía `actionId` y `action` en el cuerpo. Las decisiones antiguas devuelven HTTP 400. Las funciones de retorno del anfitrión MCP siguen devolviendo un booleano.

## Migrar desde 0.4.0

### Sustituir métodos de hilo por llamadas al agente

Sustituye `agent.thread()` por [llamadas al agente](agent.md#run-the-agent). Quita `storage` de la creación del agente y pasa almacenamiento limitado al usuario autenticado y al recurso en cada llamada, incluida `handle`. Solo puedes omitir `storage` en una consulta puntual sin acciones registradas. Con acciones, todas las llamadas necesitan almacenamiento, incluidas las consultas. Para continuar la conversación incluso en memoria, pasa almacenamiento y conserva el `threadId` devuelto.

| v0.4.0 | SDK actual |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Si usas MCP, actualiza `@agent-inside/core` y `@agent-inside/mcp` juntos.

- Sustituye `invoke()` por una [llamada directa a la herramienta](README.md#1-call-the-tool-directly).
- Donde usabas `allowed()` para controlar la visibilidad, reutiliza el predicado que pasas a `enabled`. Puedes decidir qué mostrar sin ejecutar la herramienta.
- Los métodos `run()`, `handle()` y `restore()` lanzan excepciones ante propiedades desconocidas. Sustituye `token_budget` por `tokenBudget` y `approvalTimeout` por `approvalTimeoutMs`.

### Comprobar ID guardados y solicitudes HTTP

Usa UUID generados por el SDK al continuar la conversación. No puedes conservar los ID personalizados. Empieza sin ID de hilo y guarda la correspondencia entre el UUID devuelto y el ID de tu aplicación. Recupera los comprobantes de ID anteriores en el entorno antiguo.

Trata los ID de acción como cadenas opacas. Actualmente tienen 76 caracteres. Usa columnas de texto para claves de idempotencia e ID de comprobante y revisa los límites de longitud de los sistemas posteriores. Actualiza todos los procesos capaces de reanudar hilos antes de cambiar los plazos de aprobación. Las versiones anteriores podrían rechazar el campo de duración.

Para [HTTP](../examples/http.md), sustituye los tres campos de decisión por `actionId` y `action`. Lee `status` y `output` y gestiona eventos SSE `error`. En los filtros de turnos sustituye `resume` por `approve` y `reject`.

## Actualizar tu aplicación

Revisa cada uso de una API anterior en tu aplicación.

### Gestionar resultados y fallos

Sustituye `finishReason` y `actionStatus` por [`result.status`](../reference/typescript-agent.md#async-agentrun). Una respuesta devuelve `completed`, una escritura completada devuelve `executed` y una propuesta rechazada devuelve `rejected`. Lee el texto, las respuestas tipadas y los mensajes públicos de confirmación en `output`.

Consulta los recuentos de tokens en los [registros de turnos](../reference/logging.md). Trata `outcome_unknown` como resultado y verifica el servicio original antes de reintentar la escritura.

### Llamar directamente a las acciones

Los agentes ahora necesitan un modelo. Sustituye las propuestas que eligen una acción por nombre por una [llamada directa desde el formulario](approval.md#request-approval-in-a-form). Las funciones de aprobación MCP reciben directamente el resultado pendiente y el contexto de confianza. Proporciona una fábrica de almacenamiento limitada al solicitante.

Las llamadas a funciones, los formularios y MCP guardan una única acción bajo un ID de herramienta estable. Para [recuperar una propuesta nueva de MCP mediante la acción](../examples/typescript-mcp.md#recover-a-missed-response), pasa la versión del servidor.

### Separar presupuestos y aprobación

Sustituye `previewInChat` por `preview`. Para preguntas sobre precios, registra una consulta que reutilice el cálculo y devuelva solo campos públicos. Comprueba el acceso por separado. Regístrala en MCP solo si los clientes la necesitan.

Trata una solicitud de precio como una consulta normal. Muestra un cambio como guardado solo cuando el servicio devuelva un comprobante.

Comprueba los nombres de herramienta autorizados en hilos guardados. Para conservar la lista, registra la consulta como `preview_<name>` con los mismos permisos. Mantén el ID de herramienta y la versión del contrato si el significado de la operación no cambia.

### Leer propuestas pendientes

Comprueba `result.status === 'pending'` en la primera solicitud y cuando cambien las condiciones. El SDK eliminó el motivo de finalización `interrupted`, `result.interrupt` y `result.preview`. Lee `toolId`, `summary`, `changes`, `warnings` y `expiresAt` del resultado y luego [muestra la propuesta y pide una decisión](approval.md#request-approval-in-chat).

Actualiza los [clientes JSON y SSE](../reference/http.md#pending-approval) y filtros de registros para procesar `pending`. HTTP usa campos de nivel superior en camelCase.

### Gestionar errores en tu aplicación

Elimina `reconcile` de las definiciones de herramientas y los filtros de registros. Captura excepciones de consultas, vistas previas, comprobaciones de aprobación y escrituras al llamar a la acción o a `agent.run()`. Guarda el ID del hilo y `actionId` antes de aprobar.

Con instantáneas compatibles, usa el registro original de herramientas para recuperar comprobantes del chat. Si solo se guardó la reserva de ejecución de una escritura, `restore()` devuelve `outcome_unknown` sin consultar el servicio. [Verifica la operación original](../reference/errors.md#when-the-outcome-is-unknown) antes de proponer otro cambio. El SDK no reintentará la escritura.

### Migrar vistas previas directas

Las acciones requieren aprobación por defecto. Pasa `storage` con el ámbito adecuado a la función o al agente. Solo el código de confianza del anfitrión puede establecer `preview: false` cuando la aplicación permite la ejecución inmediata. Una llamada inmediata devuelve el resultado de negocio validado sin guardarlo en un hilo.

Descarta los hashes pendientes. [Llama a la función](approval.md#test-what-happens-when-the-price-changes) para mostrar otra propuesta. Envía el `actionId` mostrado por el mismo canal. Si cambian las condiciones, pide otra decisión.

## Cambios desde 0.3.0

### Identificar acciones entre despliegues

A cada acción con `preview` asígnale un `id` estable como `id: 'booking.update'`. Las consultas pueden omitirlo. Los ID deben ser únicos por agente o servidor MCP. Conserva los nombres de herramientas existentes.

Si una propuesta guardada o una escritura con ejecución reservada carece del ID de herramienta original, el SDK genera una excepción y registra `thread_conflict` si hay un registrador configurado.

### Comprobar la validación de entradas

Verifica las transformaciones de esquema de las acciones de agentes y MCP. Devuelve JSON simple aunque antes devolvieras instancias de clases.

## Migrar de 0.2 a 0.3

Esta sección parte de los cambios de 0.3 y explica cómo adaptar código de 0.2 al SDK actual. La [lista de otros cambios](#other-changes) describe el comportamiento al publicarse 0.3.

### Actualizar la aplicación

Actualiza juntos el [SDK principal](README.md) y los [paquetes de MCP y autenticación](../examples/typescript-mcp.md) que uses. El SDK publicado incluye el entorno de ejecución de Rust.

Elimina `kind: ToolKind.Read` de las consultas y define `outputSchema` para resultados públicos. Deja que TypeScript infiera el mapa de herramientas para comprobar argumentos y requisitos de almacenamiento. En NestJS, monta el [manejador HTTP](../examples/http.md) en una ruta autenticada existente.

Para MCP, define `enabled` explícitamente y vuelve a comprobar los permisos en el servicio de negocio. Antes de cambiar de emisor, retira el endpoint antiguo y revoca las autorizaciones y tokens que ya no uses. Obtén otra autorización para el recurso nuevo.

### Migrar el enrutamiento de modelos

La versión 0.3 eliminó el enrutamiento automático. En el SDK actual, pasa [tres modelos](agent.md#route-questions-by-difficulty) a `model` para enrutar cada pregunta.
Especifica `router` para elegir un modelo de clasificación independiente.

### Conservar el endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo. Actualiza la conexión antes de iniciar una conversación.

Sustituye `openAICompatible` de `@agent-inside/core/provider`. Importa `createOpenAI` de `@ai-sdk/openai` y pasa `createOpenAI({ baseURL, apiKey }).chat(id)` como [modelo](agent.md#choose-a-model-for-the-task).

### Migrar escrituras que requieren aprobación

Registra los cambios junto con las consultas en `tools`. Cada acción del agente requiere vista previa. Configura la `version` del contrato en el agente y pasa `storage` persistente en cada llamada. Obtén la [aprobación explícita del usuario](approval.md).

Elimina `kind: ToolKind.Action` y `approval`. Cuando `result.status === 'pending'`, usa `result.actionId` para la decisión. Sustituye `idempotencyKey` por `actionId` al ejecutar y `expectedVersion` por `revision` al confirmar la escritura.

[Reabre el hilo](approval.md#recover-when-no-response-arrives-after-approval) para verificar o recuperar el cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Comportamiento anterior | Comportamiento en 0.3 |
| --- | --- |
| Manejadores HTTP separados para chat y reanudación | [Un endpoint autenticado](../examples/http.md) gestiona preguntas, decisiones y recuperación. |
| Autenticación o almacenamiento independiente de tokens personales | Reutiliza la identidad verificada o el emisor OAuth del anfitrión sin gestionar tokens aparte. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](agent.md#attach-images-and-pdfs) por turno y limita las cargas en la aplicación. |
| Conversaciones largas | Los [hilos](storage.md#choose-a-storage-format) conservan un número limitado de intercambios recientes sin resumen automático. |
| Paginación automática de resultados | Devuelve una página cada vez desde el servicio de negocio y declara un cursor en la herramienta. |
| Paquete específico de trazas | Usa eventos de progreso y recuentos declarados de tokens. No se incluye exportador. |
| Ejemplos de frameworks y despliegue | Consulta [NestJS sin servidor](../../examples/typescript/serverless-nestjs/) y los ejemplos ejecutables de servicios, HTTP, SQL y MCP en las [pruebas](../../test) y el [Playground](../../playground). |

Para integraciones antiguas, consulta el [código de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).

## Verificar la migración

Antes de redirigir el tráfico de producción, prueba lo siguiente con una reserva de prueba.

1. [Consulta la disponibilidad](tools.md#1-test-without-a-model). Para cuatro, espera las 19:00 y las 20:00. Para seis, solo las 20:00.
2. [Reabre la conversación](agent.md#retrieve-a-conversation). El mismo usuario debería ver la pregunta y la respuesta en orden. Otro usuario no debería tener acceso.
3. [Cambia el precio antes de aprobar](approval.md#ask-again-when-the-price-changes). Aprobar la propuesta de $200 debe dejar la reserva intacta. Aprobar la nueva de $220 debe actualizarla una sola vez.
4. [Simula la pérdida de la respuesta tras confirmar el cambio](approval.md#recover-when-no-response-arrives-after-approval). Verifica el resultado original sin reenviar el cambio.
