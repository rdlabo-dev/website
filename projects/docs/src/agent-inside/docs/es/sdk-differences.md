---
title: Diferencias entre los SDK
sourceRevision: 772a078a2d0a4af11c9c4325bc7d19c971176b6945f082268c5bd7e5c26572a6
---

La [API de TypeScript](typescript/reference.md) define las operaciones compartidas de agentes e hilos. La [API de Python](python/reference.md) usa `Agent(...)` para `createAgent(...)` y snake_case para métodos como `run_streamed`. La generación de la API comprueba ambos conjuntos de métodos, `tool` y `ToolKind`.

Ambos SDK permiten consultar la disponibilidad y solicitar aprobación antes de escribir. Elige según tu aplicación y su almacenamiento.

| Tarea | TypeScript | Python |
| --- | --- | --- |
| Compartir consulta | Reutiliza una lectura de Core | Reutiliza una lectura tipada con el extra `mcp`. |
| Revisar lecturas relacionadas | Core deriva [resúmenes de campos](typescript/tools.md#reviewing-related-reads) de las lecturas ofrecidas | El revisor integrado de Chat Completions usa los mismos resúmenes de [funciones tipadas](python/tools.md#validate-a-read-result). |
| Resolver fechas relativas | Pasa la fecha comercial del restaurante en las [instrucciones de ejecución](typescript/tools.md#dates-in-portable-tools). | Pasa los mismos datos en las [instrucciones de ejecución](python/tools.md#dates-in-portable-tools). |
| Limitar acceso | Define `enabled` en la herramienta con contexto de confianza. | Define `enabled` en la herramienta con contexto de confianza. |
| Escribir por MCP | Consume la aprobación del host para acciones protegidas | Ofrece [acciones versionadas](python/mcp.md#offer-a-change) con operación y diario del host. |
| Explorar un cambio | Pasa solo `preview` al chat. Registra estimaciones independientes como lecturas. | Pasa [`preview`](python/tools.md#preview-a-change) al chat. Registra estimaciones independientes como lecturas. |
| Aprobar y recuperar | Ejecución versionada, almacén bloqueado y comprobantes de negocio | `contract_version`, ID de operación estable y diario original |
| Continuar conversación | Usa un hilo | [Inicia o reanuda un hilo](python/conversations.md) por ID en un almacén de ámbito limitado. |
| Mostrar respuesta | Pasa un esquema de salida | Pasa un [tipo de retorno](python/api.md#structured-answers) y usa `result.output`. |
| Limitar resultados | `toModelOutput`, `paginate` | [Selecciona campos y pagina](python/tools.md#select-public-fields) con `@tool(kind=ToolKind.READ)`. |
| Preparar borrador | `ToolKind.Proposal` | [Registra propuestas](python/tools.md#draft-a-change). |
| Cancelar cambio pendiente | Rechaza la interrupción | [Rechaza la interrupción](python/conversations.md#resume-an-action) con `approved=False`. |
| Alimentar una pantalla | Solicitud y respuesta de Fetch | [JSON o SSE con Starlette](python/api.md#agenthandle). |
| Ampliar MCP | Opciones de servidor y catálogo | [Controladores del SDK oficial](python/mcp.md#resources-and-prompts). |

TypeScript usa Standard Schema y admite la preparación de solicitudes específica de cada aplicación. Python acepta las [anotaciones compatibles](python/tools.md#define-inputs) y deja en manos del framework el análisis personalizado de las solicitudes HTTP. Al recuperar una lectura, Python vuelve a procesar la pregunta y puede repetir las lecturas y la inferencia. La recuperación de escrituras usa el diario de operaciones de negocio. Los almacenes de hilos y los cursores son específicos de cada SDK.

Mantén las operaciones pendientes en el SDK y almacenamiento originales. Ninguno ofrece transacciones que abarquen la base de datos del host y un servicio externo.

Ambos SDK prueban el [contrato común](tool-contract.md) con los mismos [datos de aprobación](../test/fixtures/tool-contract/approval.v1.json). Consulta los requisitos de almacenamiento en [TypeScript](typescript/confirmation.md) y [Python](python/confirmation.md).
