---
title: "Documentation Agent Inside"
sourceRevision: e8ec373e65d25127d98b41e16a57a4b3f3a12c6b98d05b97d275cfcc3c31c6dd
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) · [Démarrage rapide avec TypeScript](typescript/README.md) · [Démarrage rapide avec Python](python/README.md)

## Concepts

[Pourquoi Agent Inside ?](concepts/motivation.md) · [Un outil, trois usages](concepts/tools.md) · [Agent Harness](concepts/agent-loop.md) · [Normes](concepts/standards.md) · [Bancs d’essai](concepts/benchmarks.md)

## API

| | TypeScript | Python |
| --- | --- | --- |
| Outil | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agent | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| Serveur MCP | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

<a id="guides-by-language"></a>

## Guides

### Modèles et sorties structurées

- Modèles — [TypeScript](typescript/models.md) · [Python](python/models.md)
- [Contexte](guides/context.md)
- Entrées et sorties — [TypeScript](typescript/inputs.md) · [Python](python/inputs.md)

### Approbation et reprise

- [Fonctionnement de l’approbation](concepts/approval.md) · [Implémentation TypeScript](typescript/drafts.md) · [Implémentation Python](python/drafts.md)
- [Reprise](concepts/recovery.md)

<a id="http"></a>
<a id="mcp-and-authorization"></a>

### HTTP et MCP

[Requêtes et réponses du chat](guides/http.md) · [Autorisation MCP](guides/authorization.md)

## Référence du SDK

[TypeScript](api/README.md) · [Python](api/python.md)

## Exemples

[Réservation en TypeScript](../test/booking.ts) · [Réservation en Python](../test/booking.py) · [NestJS et PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Passer à la version 0.3

[Migration TypeScript](typescript/migration.md) · [Migration Python](python/migration.md)
