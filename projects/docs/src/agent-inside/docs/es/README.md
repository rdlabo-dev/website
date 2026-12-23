---
title: "Documentación de Agent Inside"
sourceRevision: b22e1e4cfdf98ff50bce5888fea40911a61fad5c7297d7d73ecc9cf6948e49d5
---

<a id="guides-by-language"></a>
<a id="sdk-guides"></a>
<a id="api"></a>
<a id="typescript"></a>
<a id="python"></a>
<a id="models-and-structured-output"></a>

## Empieza por tu aplicación

| Objetivo | Qué aporta tu aplicación | TypeScript | Python |
| --- | --- | --- | --- |
| Modificar una reserva y añadir aprobación | Sin clave de API ni base de datos | [Inicio rápido](typescript/README.md) | [Inicio rápido](python/README.md) |
| Definir y llamar a una herramienta | Tu función, esquemas y comprobación de acceso | [Herramienta](typescript/tools.md) | [Herramienta](python/tools.md) |
| Hacer una pregunta | Un modelo y las herramientas que puede usar | [Agente](typescript/agent.md) | [Agente](python/agent.md) |
| Conectar un proveedor | Un ID de modelo y credenciales del servidor | [Modelos](typescript/models.md) | [Modelos](python/models.md) |
| Adjuntar archivos o pedir una respuesta tipada | Archivos o un esquema de salida para este turno | [Entradas y salidas](typescript/inputs.md) | [Entradas y salidas](python/inputs.md) |
| Continuar una conversación | Almacenamiento limitado al solicitante y el ID de hilo devuelto | [Hilo](typescript/agent.md#thread) | [Hilo](python/agent.md#thread) |
| Confirmar un cambio | Vista previa, escritura, almacenamiento delimitado y decisión del cliente | [Aprobación](typescript/approval.md) | [Aprobación](python/approval.md) |
| Exponer herramientas mediante MCP | El solicitante autenticado y las herramientas permitidas | [MCP](typescript/mcp.md) | [MCP](python/mcp.md) |

Pasa los servicios privados y los permisos mediante el [contexto](guides/context.md). Si se pierde una respuesta tras una escritura, [comprueba la operación guardada](guides/recovery.md) antes de reintentarlo.

## Conceptos

- [Motivación](concepts/motivation.md)
- [Una herramienta, tres usos](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Estándares](concepts/standards.md)
- [Pruebas de rendimiento](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Guías

- [Contexto e historial](guides/context.md)
  - [Paginación](guides/context.md#paging)
  - [Observar las llamadas](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Aprobación](guides/approval.md)
- [Recuperación](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat por HTTP](guides/http.md)
- [Autorización de MCP](guides/authorization.md)

## Ejemplos

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Reservas en TypeScript](../test/booking.ts)
- [Reservas en Python](../test/booking.py)
- [NestJS y PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Entornos de ejecución compatibles

- Los ejemplos de **TypeScript** se prueban con Node.js 24.
- Los paquetes wheel de **Python** admiten CPython estándar 3.12 o posterior en Linux (glibc 2.17 o posterior, x86-64 o arm64), macOS arm64 y Windows x86-64.

<a id="sdk-reference"></a>

## Referencia de la API

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Migración

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
