---
title: "Documentation Agent Inside"
sourceRevision: b22e1e4cfdf98ff50bce5888fea40911a61fad5c7297d7d73ecc9cf6948e49d5
---

<a id="guides-by-language"></a>
<a id="sdk-guides"></a>
<a id="api"></a>
<a id="typescript"></a>
<a id="python"></a>
<a id="models-and-structured-output"></a>

## Partir de votre application

| Objectif | Ce que fournit votre application | TypeScript | Python |
| --- | --- | --- | --- |
| Modifier une réservation et ajouter une approbation | Ni clé d’API ni base de données | [Démarrage rapide](typescript/README.md) | [Démarrage rapide](python/README.md) |
| Définir et appeler un outil | Votre fonction, les schémas et le contrôle d’accès | [Outil](typescript/tools.md) | [Outil](python/tools.md) |
| Poser une question | Un modèle et les outils à sa disposition | [Agent](typescript/agent.md) | [Agent](python/agent.md) |
| Connecter un fournisseur | Un identifiant de modèle et des identifiants d’accès côté serveur | [Modèles](typescript/models.md) | [Modèles](python/models.md) |
| Joindre des fichiers ou demander une réponse typée | Des fichiers ou un schéma de sortie pour ce tour | [Entrées et sorties](typescript/inputs.md) | [Entrées et sorties](python/inputs.md) |
| Poursuivre une conversation | Un stockage limité à l’appelant et l’identifiant du fil renvoyé | [Fil](typescript/agent.md#thread) | [Fil](python/agent.md#thread) |
| Confirmer une modification | Un aperçu, une écriture, un stockage délimité et la décision du client | [Approbation](typescript/approval.md) | [Approbation](python/approval.md) |
| Exposer des outils via MCP | L’appelant authentifié et les outils autorisés | [MCP](typescript/mcp.md) | [MCP](python/mcp.md) |

Transmettez les services privés et les permissions via le [contexte](guides/context.md). Si la réponse se perd après une écriture, [vérifiez l’opération enregistrée](guides/recovery.md) avant de réessayer.

## Concepts

- [Motivation](concepts/motivation.md)
- [Un outil, trois usages](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Normes](concepts/standards.md)
- [Bancs d’essai](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Guides

- [Contexte et historique](guides/context.md)
  - [Pagination](guides/context.md#paging)
  - [Suivi des appels](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Approbation](guides/approval.md)
- [Récupération](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat via HTTP](guides/http.md)
- [Autorisation MCP](guides/authorization.md)

## Exemples

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Réservation en TypeScript](../test/booking.ts)
- [Réservation en Python](../test/booking.py)
- [NestJS et PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Environnements d’exécution pris en charge

- Les exemples **TypeScript** sont testés avec Node.js 24.
- Les paquets wheel **Python** prennent en charge CPython standard 3.12+ sous Linux (glibc 2.17+, x86-64 ou arm64), macOS arm64 et Windows x86-64.

<a id="sdk-reference"></a>

## Référence de l’API

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Migration

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
