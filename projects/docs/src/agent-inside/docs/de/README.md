---
title: "Dokumentation zu Agent Inside"
sourceRevision: e8ec373e65d25127d98b41e16a57a4b3f3a12c6b98d05b97d275cfcc3c31c6dd
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) · [Schnellstart für TypeScript](typescript/README.md) · [Schnellstart für Python](python/README.md)

## Konzepte

[Motivation](concepts/motivation.md) · [Ein Tool, drei Einsatzmöglichkeiten](concepts/tools.md) · [Agent Harness](concepts/agent-loop.md) · [Standards](concepts/standards.md) · [Benchmarks](concepts/benchmarks.md)

## API

| | TypeScript | Python |
| --- | --- | --- |
| Tool | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agent | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP-Server | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

<a id="guides-by-language"></a>

## Leitfäden

### Modelle und strukturierte Ausgabe

- Modelle – [TypeScript](typescript/models.md) · [Python](python/models.md)
- [Kontext](guides/context.md)
- Ein- und Ausgaben – [TypeScript](typescript/inputs.md) · [Python](python/inputs.md)

### Freigabe und Wiederherstellung

- [So funktioniert die Freigabe](concepts/approval.md) · [In TypeScript implementieren](typescript/drafts.md) · [In Python implementieren](python/drafts.md)
- [Wiederherstellung](concepts/recovery.md)

<a id="http"></a>
<a id="mcp-and-authorization"></a>

### HTTP und MCP

[Chatanfragen und Antworten](guides/http.md) · [MCP-Autorisierung](guides/authorization.md)

## SDK-Referenz

[TypeScript](api/README.md) · [Python](api/python.md)

## Beispiele

[Buchung in TypeScript](../test/booking.ts) · [Buchung in Python](../test/booking.py) · [NestJS und PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Auf 0.3 aktualisieren

[TypeScript-Migration](typescript/migration.md) · [Python-Migration](python/migration.md)
