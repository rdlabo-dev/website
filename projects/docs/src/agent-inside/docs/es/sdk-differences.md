---
title: Diferencias entre los SDK
sourceRevision: 88660f3877779d421436ac0c1a293e9202957cf64b5ce805ac515e089a85e2e4
---

Ambos SDK permiten consultar la disponibilidad y solicitar aprobación antes de escribir. Elige según tu aplicación y su almacenamiento.

| Tarea | TypeScript | Python |
| --- | --- | --- |
| Compartir una consulta | Reutiliza una lectura de Core | Reutiliza una lectura tipada con el extra `mcp` |
| Revisar lecturas relacionadas | Core puede generar [resúmenes de campos](typescript/tools.md#reviewing-related-reads) a partir de las lecturas ofrecidas | Describe la fuente en el docstring. Python no genera estos resúmenes |
| Limitar el acceso | Usa permisos del catálogo o herramientas elegidas por el host y comprueba el destino | Usa `authorized_tools` o selecciona lecturas en el host. Vincula los servicios al solicitante |
| Escribir por MCP | Consume la aprobación del host en acciones protegidas | Escribe en la aplicación. MCP solo permite lecturas |
| Simular cambios | Permite una vista previa del catálogo o registra `previewOf(action)` | Expón explícitamente una consulta autorizada sin efectos secundarios. Las vistas previas del diario permiten revisar la acción |
| Aprobar y recuperar | Ejecución versionada, almacenamiento bloqueado y comprobantes de operaciones | `contract_version`, identificador de operación estable y diario original |
| Continuar la conversación | Usa un hilo | Pasa los turnos anteriores |

Mantén las operaciones pendientes en el SDK y almacenamiento originales. Ninguno ofrece transacciones que abarquen la base de datos del host y un servicio externo.

Ambos SDK prueban el [contrato común](tool-contract.md) con los mismos [datos de aprobación](../test/fixtures/tool-contract/approval.v1.json). Consulta los requisitos de almacenamiento en [TypeScript](typescript/confirmation.md) y [Python](python/confirmation.md).
