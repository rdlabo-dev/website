---
title: "Actualizar de 0.2 a 0.3 · Python"
sourceRevision: 56beebfec7c37be80670d9930688a2250f96f34d7bbefcd3c596e1587a6c2478
---

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../guides/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

## Actualizar tu aplicación

Actualiza [agent-inside](README.md) con el [extra de MCP](mcp.md) si lo necesitas. El paquete wheel incluye el entorno de ejecución de Rust.

Decora las consultas tipadas con `@tool()`. Conserva la cadena de documentación y la anotación de retorno. Pasa las funciones decoradas a `Agent(model, tools=[...])`. Usa `agent.thread()` para preguntas posteriores.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

## Conservar un endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo actuales. Cambia la conexión antes de iniciar una conversación.

Sustituye el extra `agent-inside[chat]` por `agent-inside` y `openai`. Sustituye `openai_compatible` por `create_openai` de `agent_inside.providers`. Configura un cliente `AsyncOpenAI` con `base_url` y `api_key` y pasa `create_openai(client)(model_id)` como [modelo](models.md).

## Migrar una escritura aprobada

Registra los cambios junto con las lecturas en `tools`. Cada acción necesita una vista previa y una consulta de comprobantes (`reconcile`). Proporciona al agente almacenamiento persistente (`storage`) y una versión del contrato (`version`). Exige una [aprobación humana](../guides/approval.md) explícita.

Sustituye `actions` y `contract_version` por `tools` y `version`. Sustituye `operation` y `journal` de cada ejecución por un hilo guardado. Acepta `context`, `revision` (antes `expected_version`) y `action_id` solo como argumentos por nombre. Usa `action_id` para evitar escrituras duplicadas y localizar el comprobante.

[Vuelve a abrir el hilo](approval.md#from-a-question-to-a-confirmed-change) para confirmar o recuperar un cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

## Otros cambios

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
