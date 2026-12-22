---
title: "Migración · TypeScript"
sourceRevision: 301c7101fc9b83a536f8ebd15111fd30583db576be2fe16b71686aeff18d46b3
---

## Cambios desde 0.3.0

Asigna a cada acción que use `preview` o `previewInChat` un `id` estable, por ejemplo `tool({ ...options, id: 'booking.update' })`. Las lecturas pueden omitirlo. Todos los ID proporcionados deben ser únicos dentro de cada agente o servidor MCP. Conserva el nombre actual de la herramienta.

Antes del despliegue, [comprueba las aprobaciones y escrituras pendientes](../guides/recovery.md#switch-traffic-safely). Si una oferta guardada o una escritura cuyo derecho de ejecución ya se registró carece del ID original de herramienta, al reanudar se obtiene `thread_conflict`. Consulta el servicio original por ID de acción antes de reintentar la escritura.

Mantén `reconcile` y el almacenamiento para los agentes y MCP. La llamada directa a la herramienta es opcional y la ejecuta de inmediato por defecto. Un manejador compartido debe prever la ausencia de `revision` y `actionId` en las [llamadas directas](approval.md#define-an-action).

Revisa las transformaciones del esquema en las acciones de los agentes y MCP. Devuelve datos JSON simples, incluso si una transformación antes devolvía una instancia de clase.

## Actualizar de 0.2 a 0.3

[Resuelve las escrituras pendientes y cambia el almacenamiento de forma segura](../guides/recovery.md#switch-traffic-safely) antes de dejar la versión 0.2.

### Actualizar la aplicación

Actualiza el [SDK de Core](README.md) junto con los [paquetes de MCP o autenticación](mcp.md). Los SDK publicados incluyen el entorno de ejecución de Rust.

Quita `kind: ToolKind.Read` de las lecturas. Proporciona `outputSchema` para el resultado público. Sustituye `agent.startThread()` por `agent.thread()`. Deja que TypeScript infiera el mapa de herramientas para comprobar argumentos de acciones y almacenamiento necesario. En NestJS monta el [controlador HTTP](../guides/http.md) en la ruta autenticada existente.

Define `enabled` explícitamente para MCP. Vuelve a comprobar permisos en el servicio de negocio. Retira los endpoints antiguos de tokens y revoca permisos y tokens obsoletos antes de cambiar de emisor. Exige una autorización nueva para el recurso nuevo.

### Conservar un endpoint de Chat Completions

Reutiliza la URL, la clave de API y el ID de modelo actuales. Cambia la conexión antes de iniciar una conversación.

Sustituye `openAICompatible` de `@agent-inside/core/provider`. Instala `@ai-sdk/openai@4`, importa `createOpenAI` de `@ai-sdk/openai` y pasa `createOpenAI({ baseURL, apiKey }).chat(id)` como [modelo](models.md).

### Migrar una escritura aprobada

Registra los cambios junto con las lecturas en `tools`. Cada acción de agente necesita una vista previa y una consulta de comprobantes (`reconcile`). Proporciona al agente almacenamiento persistente (`storage`) y una versión del contrato (`version`). Exige una [aprobación humana](../guides/approval.md) explícita.

Quita `kind: ToolKind.Action` y `approval`. Usa `result.actionId` cuando exista `result.interrupt`. Pasa ese ID a `resume` como `actionId` en lugar de `interruptId`. Al ejecutar y buscar comprobantes, `actionId` sustituye a `idempotencyKey`. Usa `revision` en lugar de `expectedVersion` al confirmar la transacción.

[Vuelve a abrir el hilo](approval.md#from-a-question-to-a-confirmed-change) para confirmar o recuperar un cambio. Nunca apliques una decisión de 0.2 a una acción de 0.3.

### Otros cambios

| Antes | En 0.3 |
| --- | --- |
| Selección de modelos y servicios de revisión separados | Un modelo por defecto. Sustituye la revisión con `reviewer`. Para revisión de texto dedicada usa `provider.decisionModel(id)`. Consulta [modelos](models.md#choose-a-separate-reviewer). |
| Manejadores HTTP de chat y reanudación | [Un único endpoint autenticado](../guides/http.md) para preguntas, decisiones y recuperación. |
| Autenticación separada o almacenes de tokens personales | Reutiliza la identidad verificada del host o un emisor OAuth existente. Sin administración de tokens. |
| Respuestas tipadas y adjuntos | Pasa [archivos y un esquema de salida](inputs.md#send-an-image) por turno. Define límites de carga en la aplicación. |
| Conversaciones largas | Los [hilos](agent.md#agentthread) conservan una parte limitada del diálogo reciente sin resúmenes automáticos. |
| División automática de resultados | Devuelve una página del servicio de negocio y declara su cursor en la herramienta. |
| Paquete de trazas dedicado | Función de progreso y consumo de tokens declarado. Sin exportador integrado. |
| Ejemplos de frameworks y despliegue | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) y casos ejecutables de servicios, HTTP, SQL y MCP en [test](../../test) y el [Playground](../../playground). |

Para integraciones anteriores consulta el [código fuente de 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
