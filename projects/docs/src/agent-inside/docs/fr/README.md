---
title: "Documentation Agent Inside"
sourceRevision: 4f5e7c4feb6098828d18e4af510b5a8128229cd8a6745a209dd1fba1c78e385f
---

## Concepts

- [Motivation](concepts/motivation.md)
- [Un outil, trois usages](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Normes](concepts/standards.md)
- [Bancs d’essai](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Guides communs

- [Contexte et historique](guides/context.md)
  - [Pagination](guides/context.md#paging)
  - [Suivi des appels](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Approbation](guides/approval.md)
- [Récupération](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat via HTTP](guides/http.md)
- [Autorisation MCP](guides/authorization.md)

<a id="guides-by-language"></a>
<a id="api"></a>
<a id="models-and-structured-output"></a>

<a id="sdk-guides"></a>

## TypeScript

- [Outil](typescript/README.md)
- [Agent](typescript/agent.md)
- [Modèles](typescript/models.md)
- [Entrées et sorties](typescript/inputs.md)
- [Approbation](typescript/approval.md)
- [Serveur MCP](typescript/mcp.md)

## Python

- [Outil](python/README.md)
- [Agent](python/agent.md)
- [Modèles](python/models.md)
- [Entrées et sorties](python/inputs.md)
- [Approbation](python/approval.md)
- [Serveur MCP](python/mcp.md)

## Exemples

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Réservation en TypeScript](../test/booking.ts)
- [Réservation en Python](../test/booking.py)
- [NestJS et PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

<a id="sdk-reference"></a>

## Référence de l’API

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Mise à niveau vers la version 0.3

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
