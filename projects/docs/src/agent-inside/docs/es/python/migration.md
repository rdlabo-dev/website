---
title: "Migración · Python"
sourceRevision: 51e0d58e0743eb5d9b2c86b3c651f4ea7e560f5de2de81ca1820bc1dbb522b32
---

## Cambios desde 0.3.0

Asigna a cada acción que use `preview` o `preview_in_chat` un `id` estable, por ejemplo `@tool(id="booking.update", preview=quote, reconcile=lookup)`. Las lecturas pueden omitirlo. Todos los ID proporcionados deben ser únicos dentro de cada agente o servidor MCP. Conserva el nombre actual de la herramienta.

Antes del despliegue, [comprueba las aprobaciones y escrituras pendientes](../guides/recovery.md#switch-traffic-safely). Si una oferta guardada o una escritura cuyo derecho de ejecución ya se registró carece del ID original de herramienta, al reanudar se obtiene `thread_conflict`. Consulta el servicio original por ID de acción antes de reintentar la escritura.

Mantén `reconcile` y el almacenamiento para los agentes y MCP. La llamada directa a la herramienta es opcional y la ejecuta de inmediato por defecto. Un manejador compartido debe prever la ausencia de `revision` y `action_id` en las [llamadas directas](approval.md#define-an-action).

En las acciones de Python, cambia el nombre de los argumentos de negocio llamados `preview` o `hash`. El SDK los reserva para las llamadas directas. Ahora también se validan los valores predeterminados de las entradas de herramientas. Por ejemplo, usa `guests: int = 2` en lugar de `guests: int = "2"`.

Revisa las restricciones, los validadores y los serializadores de `Annotated` de Pydantic. Las llamadas directas usan nombres de parámetros. Los agentes y MCP usan alias de entrada y reciben resultados serializados.

## Actualizar de 0.2 a 0.3

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../guides/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

### Actualizar la aplicación

Actualiza [agent-inside](README.md) con el [extra de MCP](mcp.md) si lo necesitas. El paquete wheel incluye el entorno de ejecución de Rust.

Decora las consultas tipadas con `@tool()`. Conserva la cadena de documentación y la anotación de retorno. Pasa las funciones decoradas a `Agent(model, tools=[...])`. Usa `agent.thread()` para preguntas posteriores.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo actuales. Cambia la conexión antes de iniciar una conversación.

Sustituye el extra `agent-inside[chat]` por `agent-inside` y `openai`. Sustituye `openai_compatible` por `create_openai` de `agent_inside.providers`. Configura un cliente `AsyncOpenAI` con `base_url` y `api_key` y pasa `create_openai(client)(model_id)` como [modelo](models.md).

### Migrar una escritura aprobada

Registra los cambios junto con las lecturas en `tools`. Cada acción de agente necesita una vista previa y una consulta de comprobantes (`reconcile`). Proporciona al agente almacenamiento persistente (`storage`) y una versión del contrato (`version`). Exige una [aprobación humana](../guides/approval.md) explícita.

Sustituye `actions` y `contract_version` por `tools` y `version`. Sustituye `operation` y `journal` de cada ejecución por un hilo guardado. Acepta `context`, `revision` (antes `expected_version`) y `action_id` solo como argumentos por nombre. Usa `action_id` para evitar escrituras duplicadas y localizar el comprobante.

[Vuelve a abrir el hilo](approval.md#from-a-question-to-a-confirmed-change) para confirmar o recuperar un cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decision_model(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Manejadores HTTP de chat y reanudación | [Un único endpoint autenticado](../guides/http.md) para preguntas, decisiones y recuperación. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](inputs.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Los [hilos](agent.md#agentthread) conservan una parte limitada del diálogo reciente sin resúmenes automáticos. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Trazas | Usa `on_progress` y el consumo de tokens declarado. Sin exportador integrado. |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
