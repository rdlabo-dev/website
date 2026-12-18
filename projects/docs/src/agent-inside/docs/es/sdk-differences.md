---
title: Diferencias entre los SDK
sourceRevision: a0b37dc09aabbda312c7e97e3a6b82b976c0bf430bc8b2eb2a1efd5ab2136a85
---

Ambos SDK permiten consultar la disponibilidad y solicitar aprobación antes de escribir. Elige según tu aplicación y su almacenamiento.

| Tarea | TypeScript | Python |
| --- | --- | --- |
| Compartir una consulta | Reutiliza una lectura de Core | Reutiliza una lectura tipada con el extra `mcp` |
| Revisar lecturas relacionadas | Core puede generar [resúmenes de campos](typescript/tools.md#reviewing-related-reads) a partir de las lecturas ofrecidas | El revisor integrado de Chat Completions usa los mismos resúmenes de [funciones tipadas](python/tools.md#validate-a-read-result). |
| Limitar el acceso | Usa permisos del catálogo o herramientas elegidas por el host y comprueba el destino | Usa `enabled` y el contexto de la solicitud o selecciona funciones con `authorized_tools` |
| Escribir por MCP | Consume la aprobación del host en acciones protegidas | Ofrece [acciones versionadas](python/mcp.md#offer-a-change) con una operación y un diario del host |
| Simular cambios | Permite una vista previa del catálogo o registra `previewOf(action)` | Ofrece [una vista previa derivada](python/tools.md#preview-a-change) con una comprobación de autorización independiente |
| Aprobar y recuperar | Ejecución versionada, almacenamiento bloqueado y comprobantes de operaciones | `contract_version`, identificador de operación estable y diario original |
| Continuar la conversación | Usa un hilo | [Inicia o reanuda un hilo](python/conversations.md) a partir de una instantánea o un almacén de ámbito limitado |
| Mostrar una respuesta | Pasa un esquema de salida | Pasa un [tipo de retorno](python/api.md#structured-answers) y usa `result.output` |
| Restringir resultados | `toModelOutput`, `paginate` | [Selecciona campos y pagina](python/tools.md#select-public-fields) con `@read` |
| Preparar un borrador | `ToolKind.Proposal` | [Registra propuestas](python/tools.md#draft-a-change) |
| Cancelar un cambio pendiente | Rechaza una interrupción | [Cancela el registro pendiente exacto](python/confirmation.md#cancel-before-dispatch) |
| Proporcionar datos a una pantalla | Solicitud y respuesta de Fetch | [JSON o SSE con Starlette](python/api.md#agenthandle) |
| Ampliar MCP | Opciones del servidor y catálogo | [Controladores del SDK oficial](python/mcp.md#resources-and-prompts) |

TypeScript usa Standard Schema y admite la preparación de solicitudes específica de cada aplicación. Python acepta las [anotaciones compatibles](python/tools.md#define-inputs) y deja en manos del framework el análisis personalizado de las solicitudes HTTP. Al recuperar una lectura, Python vuelve a procesar la pregunta y puede repetir las lecturas y la inferencia. La recuperación de escrituras usa el diario de operaciones de negocio. Los almacenes de hilos y los cursores son específicos de cada SDK.

Mantén las operaciones pendientes en el SDK y almacenamiento originales. Ninguno ofrece transacciones que abarquen la base de datos del host y un servicio externo.

Ambos SDK prueban el [contrato común](tool-contract.md) con los mismos [datos de aprobación](../test/fixtures/tool-contract/approval.v1.json). Consulta los requisitos de almacenamiento en [TypeScript](typescript/confirmation.md) y [Python](python/confirmation.md).
