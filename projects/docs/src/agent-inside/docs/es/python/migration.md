---
title: "Actualizar de 0.2 a 0.3"
sourceRevision: 55c294c4b942a785f08b92f8f6be36f791e111590dc528f33b30eeabc7abe7c9
---

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../concepts/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

## Actualizar tu aplicación

Actualiza [agent-inside](README.md) con el [extra de MCP](mcp.md) si lo necesitas. El paquete wheel incluye el entorno de ejecución de Rust.

Decora las consultas tipadas con `@tool()`. Conserva la cadena de documentación y la anotación de retorno. Pasa las funciones decoradas a `Agent(model, tools=[...])`. Usa `agent.thread()` para preguntas posteriores.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Conserva la URL del endpoint, la clave de API y el ID del modelo. Sustituye la conexión anterior antes de iniciar la primera conversación.

Sustituye el extra `agent-inside[chat]` por `agent-inside` y `openai`. Sustituye `openai_compatible` por `create_openai` de `agent_inside.providers`. Configura un cliente `AsyncOpenAI` con `base_url` y `api_key` y pasa `create_openai(client)(model_id)` como [modelo](models.md).

### Migrar una escritura con aprobación

Para nuevas operaciones registra cambios junto a lecturas en `tools`. Proporciona una vista previa, una consulta de comprobantes (`reconcile`), `storage` persistente y `version` del contrato. Cada cambio exige aprobación explícita.

Sustituye `actions` y `contract_version` por `tools` y `version`. Sustituye `operation` y `journal` de cada ejecución por un hilo guardado. Acepta `context`, `revision` (antes `expected_version`) y `action_id` solo como argumentos por nombre. Usa `action_id` para evitar escrituras duplicadas y localizar el comprobante.

[Vuelve a abrir el hilo](drafts.md#from-a-question-to-a-confirmed-change) para confirmar o recuperar un cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Función disponible en aplicación, chat y MCP | Una lectura tipada. Activa el acceso MCP explícitamente. |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decision_model(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Ejecución directa de acciones o diario de aprobaciones del host | Usa [un agente sin modelo](drafts.md) para vista previa, aprobación explícita y recuperación de comprobantes. |
| Controladores HTTP de chat y reanudación | Un endpoint autenticado para preguntas, decisiones o restauración. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](models.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Diálogo reciente limitado. Sin resumen automático. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Trazas | Usa `on_progress` y el consumo de tokens declarado. Sin exportador integrado. |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
