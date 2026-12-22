---
title: "Documentación de Agent Inside"
sourceRevision: 4f5e7c4feb6098828d18e4af510b5a8128229cd8a6745a209dd1fba1c78e385f
---

## Conceptos

- [Motivación](concepts/motivation.md)
- [Una herramienta, tres usos](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Estándares](concepts/standards.md)
- [Pruebas de rendimiento](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Guías comunes

- [Contexto e historial](guides/context.md)
  - [Paginación](guides/context.md#paging)
  - [Observar las llamadas](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Aprobación](guides/approval.md)
- [Recuperación](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat por HTTP](guides/http.md)
- [Autorización de MCP](guides/authorization.md)

<a id="guides-by-language"></a>
<a id="api"></a>
<a id="models-and-structured-output"></a>

<a id="sdk-guides"></a>

## TypeScript

- [Herramienta](typescript/README.md)
- [Agente](typescript/agent.md)
- [Modelos](typescript/models.md)
- [Entradas y salidas](typescript/inputs.md)
- [Aprobación](typescript/approval.md)
- [Servidor MCP](typescript/mcp.md)

## Python

- [Herramienta](python/README.md)
- [Agente](python/agent.md)
- [Modelos](python/models.md)
- [Entradas y salidas](python/inputs.md)
- [Aprobación](python/approval.md)
- [Servidor MCP](python/mcp.md)

## Ejemplos

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Reservas en TypeScript](../test/booking.ts)
- [Reservas en Python](../test/booking.py)
- [NestJS y PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

<a id="sdk-reference"></a>

## Referencia de la API

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Actualizar a 0.3

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
