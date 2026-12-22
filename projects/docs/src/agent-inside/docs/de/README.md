---
title: "Agent Inside"
sourceRevision: 6e5ddff43e0d1c155b948c4ceaff74c3545743d0f909683ae1b7ce1cc30f708d
---

Definieren Sie ein Tool einmal. Rufen Sie es in Ihrer App auf, verwenden Sie es im Chat oder stellen Sie es über MCP bereit. [Probieren Sie den Playground aus](https://docs.rdlabo.dev/projects/agent-inside/playground/).

## Konzepte

[Motivation](concepts/motivation.md) · [Agent Harness](concepts/agent-loop.md) · [Standards](concepts/standards.md) · [Benchmarks](concepts/benchmarks.md)

## API

| API | TypeScript | Python |
| --- | --- | --- |
| Tool | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agent | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP-Server | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

## Leitfäden nach Programmiersprache

### Modelle und strukturierte Ausgabe

[TypeScript](typescript/models.md) · [Python](python/models.md)

### Freigabe und Wiederherstellung

[Garantien des Hosts](concepts/approval.md) · [Wiederherstellung](concepts/recovery.md) · [TypeScript](typescript/drafts.md) · [Python](python/drafts.md)

### HTTP

[Fetch- und ASGI-Handler](guides/http.md)

### MCP und Autorisierung

[OAuth-Prüfung für TypeScript und Python](guides/authorization.md)

## API-Referenz

[TypeScript](api/README.md) · [Python](api/python.md)

## Beispiele

[Buchung in TypeScript](../test/booking.ts) · [Buchung in Python](../test/booking.py) · [NestJS und PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Auf 0.3 aktualisieren

[TypeScript](typescript/migration.md) · [Python](python/migration.md)
