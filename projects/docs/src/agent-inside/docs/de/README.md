---
title: "Dokumentation zu Agent Inside"
sourceRevision: 4f5e7c4feb6098828d18e4af510b5a8128229cd8a6745a209dd1fba1c78e385f
---

## Konzepte

- [Motivation](concepts/motivation.md)
- [Ein Tool, drei Einsatzmöglichkeiten](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Standards](concepts/standards.md)
- [Benchmarks](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Gemeinsame Anleitungen

- [Kontext und Verlauf](guides/context.md)
  - [Seitennavigation](guides/context.md#paging)
  - [Aufrufe beobachten](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Freigabe](guides/approval.md)
- [Wiederherstellung](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat über HTTP](guides/http.md)
- [MCP-Autorisierung](guides/authorization.md)

<a id="guides-by-language"></a>
<a id="api"></a>
<a id="models-and-structured-output"></a>

<a id="sdk-guides"></a>

## TypeScript

- [Tool](typescript/README.md)
- [Agent](typescript/agent.md)
- [Modelle](typescript/models.md)
- [Ein- und Ausgaben](typescript/inputs.md)
- [Freigabe](typescript/approval.md)
- [MCP-Server](typescript/mcp.md)

## Python

- [Tool](python/README.md)
- [Agent](python/agent.md)
- [Modelle](python/models.md)
- [Ein- und Ausgaben](python/inputs.md)
- [Freigabe](python/approval.md)
- [MCP-Server](python/mcp.md)

## Beispiele

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Buchung in TypeScript](../test/booking.ts)
- [Buchung in Python](../test/booking.py)
- [NestJS und PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

<a id="sdk-reference"></a>

## API-Referenz

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Upgrade auf 0.3

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
