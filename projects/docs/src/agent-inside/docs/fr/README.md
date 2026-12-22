---
title: "Agent Inside"
sourceRevision: 6e5ddff43e0d1c155b948c4ceaff74c3545743d0f909683ae1b7ce1cc30f708d
---

Définissez un outil une seule fois. Appelez-le depuis l’application, utilisez-le dans le chat ou exposez-le via MCP. [Essayez le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/).

## Concepts

[Pourquoi Agent Inside ?](concepts/motivation.md) · [Agent Harness](concepts/agent-loop.md) · [Normes](concepts/standards.md) · [Bancs d’essai](concepts/benchmarks.md)

## API

| API | TypeScript | Python |
| --- | --- | --- |
| Outil | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| Agent | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| Serveur MCP | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

## Guides par langage

### Modèles et sorties structurées

[TypeScript](typescript/models.md) · [Python](python/models.md)

### Approbation et reprise

[Garanties de l’hôte](concepts/approval.md) · [Reprise](concepts/recovery.md) · [TypeScript](typescript/drafts.md) · [Python](python/drafts.md)

### HTTP

[Gestionnaires Fetch et ASGI](guides/http.md)

### MCP et autorisation

[Vérification OAuth en TypeScript et en Python](guides/authorization.md)

## Référence de l’API

[TypeScript](api/README.md) · [Python](api/python.md)

## Exemples

[Réservation en TypeScript](../test/booking.ts) · [Réservation en Python](../test/booking.py) · [NestJS et PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Passer à la version 0.3

[TypeScript](typescript/migration.md) · [Python](python/migration.md)
