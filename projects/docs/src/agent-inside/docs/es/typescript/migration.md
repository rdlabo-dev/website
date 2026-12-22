---
title: "Actualizar de 0.2 a 0.3"
sourceRevision: 669dc9e673472746b9ff4c0e691ddd6ae9d04fbe238ced21c4d1f6330d43231c
---

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../concepts/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

## Actualizar tu aplicación

Actualiza el [SDK de Core](README.md) junto con los [paquetes de MCP o autenticación](mcp.md). Los SDK publicados incluyen el entorno de ejecución de Rust.

Quita `kind: ToolKind.Read` de las lecturas. Proporciona `outputSchema` para el resultado público. Sustituye `agent.startThread()` por `agent.thread()`. Deja que TypeScript infiera el mapa de herramientas para comprobar argumentos de acciones y almacenamiento necesario. En NestJS monta el [controlador HTTP](../../BUILD.md#app-http-endpoint) en la ruta autenticada existente.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Conserva la URL del endpoint, la clave de API y el ID del modelo. Sustituye la conexión anterior antes de iniciar la primera conversación.

Sustituye `openAICompatible` de `@agent-inside/core/provider`. Instala `@ai-sdk/openai@4`, importa `createOpenAI` de `@ai-sdk/openai` y pasa `createOpenAI({ baseURL, apiKey }).chat(id)` como [modelo](models.md).

### Migrar una escritura con aprobación

Para nuevas operaciones registra cambios junto a lecturas en `tools`. Proporciona una vista previa, una consulta de comprobantes (`reconcile`), `storage` persistente y `version` del contrato. Cada cambio exige aprobación explícita.

Quita `kind: ToolKind.Action` y `approval`. Usa `result.actionId` cuando exista `result.interrupt`. Pasa ese ID a `resume` como `actionId` en lugar de `interruptId`. Al ejecutar y buscar comprobantes, `actionId` sustituye a `idempotencyKey`. Usa `revision` en lugar de `expectedVersion` al confirmar la transacción.

[Vuelve a abrir el hilo](drafts.md#from-a-question-to-a-confirmed-change) para confirmar o recuperar un cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Función disponible en aplicación, chat y MCP | Una lectura tipada. Activa el acceso MCP explícitamente. |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decisionModel(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Ejecución directa de acciones o diario de aprobaciones del host | Usa [un agente sin modelo](drafts.md) para vista previa, aprobación explícita y recuperación de comprobantes. |
| Controladores HTTP de chat y reanudación | Un endpoint autenticado para preguntas, decisiones o restauración. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](models.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Diálogo reciente limitado. Sin resumen automático. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Paquete de trazas dedicado | Función de progreso y consumo de tokens declarado. Sin exportador integrado. |
| Ejemplos de frameworks y despliegue | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) y casos ejecutables de servicios, HTTP, SQL y MCP en [test](../../test) y el [Playground](../../playground). |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
