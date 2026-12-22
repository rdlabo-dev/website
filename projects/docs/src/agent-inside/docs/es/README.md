---
title: "Agent Inside"
sourceRevision: 6e5ddff43e0d1c155b948c4ceaff74c3545743d0f909683ae1b7ce1cc30f708d
---

Define una herramienta una sola vez. Invócala desde tu aplicación, úsala en el chat o exponla por MCP. [Prueba el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/).

## Conceptos

[Motivación](concepts/motivation.md) · [Agent Harness](concepts/agent-loop.md) · [Estándares](concepts/standards.md) · [Pruebas de rendimiento](concepts/benchmarks.md)

## API

| API | TypeScript | Python |
| --- | --- | --- |
| Herramienta | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agente | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| Servidor MCP | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

## Guías por lenguaje

### Modelos y salida estructurada

[TypeScript](typescript/models.md) · [Python](python/models.md)

### Aprobación y recuperación

[Garantías del host](concepts/approval.md) · [Recuperación](concepts/recovery.md) · [TypeScript](typescript/drafts.md) · [Python](python/drafts.md)

### HTTP

[Controladores Fetch y ASGI](guides/http.md)

### MCP y autorización

[Verificación OAuth para TypeScript y Python](guides/authorization.md)

## Referencia de la API

[TypeScript](api/README.md) · [Python](api/python.md)

## Ejemplos

[Reservas en TypeScript](../test/booking.ts) · [Reservas en Python](../test/booking.py) · [NestJS y PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Actualizar a 0.3

[TypeScript](typescript/migration.md) · [Python](python/migration.md)
