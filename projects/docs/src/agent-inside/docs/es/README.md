---
title: "Documentación de Agent Inside"
sourceRevision: e8ec373e65d25127d98b41e16a57a4b3f3a12c6b98d05b97d275cfcc3c31c6dd
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) · [Inicio rápido con TypeScript](typescript/README.md) · [Inicio rápido con Python](python/README.md)

## Conceptos

[Motivación](concepts/motivation.md) · [Una herramienta, tres usos](concepts/tools.md) · [Agent Harness](concepts/agent-loop.md) · [Estándares](concepts/standards.md) · [Pruebas de rendimiento](concepts/benchmarks.md)

## API

| | TypeScript | Python |
| --- | --- | --- |
| Herramienta | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agente | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| Servidor MCP | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

<a id="guides-by-language"></a>

## Guías

### Modelos y salida estructurada

- Modelos · [TypeScript](typescript/models.md) · [Python](python/models.md)
- [Contexto](guides/context.md)
- Entradas y salidas · [TypeScript](typescript/inputs.md) · [Python](python/inputs.md)

### Aprobación y recuperación

- [Cómo funciona la aprobación](concepts/approval.md) · [Implementación en TypeScript](typescript/drafts.md) · [Implementación en Python](python/drafts.md)
- [Recuperación](concepts/recovery.md)

<a id="http"></a>
<a id="mcp-and-authorization"></a>

### HTTP y MCP

[Solicitudes y respuestas de chat](guides/http.md) · [Autorización MCP](guides/authorization.md)

## Referencia del SDK

[TypeScript](api/README.md) · [Python](api/python.md)

## Ejemplos

[Reservas en TypeScript](../test/booking.ts) · [Reservas en Python](../test/booking.py) · [NestJS y PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Actualizar a 0.3

[Migración de TypeScript](typescript/migration.md) · [Migración de Python](python/migration.md)
