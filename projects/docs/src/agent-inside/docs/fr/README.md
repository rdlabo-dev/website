---
title: "Documentation Agent Inside"
sourceRevision: 0b0fdfbea9a62196e9578c9322d69204d2f98d8ed285033c42c29360bf25a021
---

## Démarrage rapide

Définissez `tables` une fois pour répondre à « Avez-vous une table pour quatre ce soir ? » puis utilisez cet outil dans votre application, le chat et MCP.

- [Premiers pas en TypeScript](typescript/README.md)
- [Premiers pas en Python](python/README.md)

## Guides

- Outils — réutiliser les fonctions existantes et contrôler l’accès
  - [TypeScript](typescript/tools.md)
  - [Python](python/tools.md)
- Agents — ajouter un chat à votre application
  - [TypeScript](typescript/agent.md)
  - [Python](python/agent.md)
- Stockage — enregistrer et reprendre des conversations
  - [TypeScript](typescript/storage.md)
  - [Python](python/storage.md)
- Approbation — permettre aux utilisateurs de vérifier les modifications avant l’enregistrement
  - [TypeScript](typescript/approval.md)
  - [Python](python/approval.md)
- Authentification et autorisation MCP — identifier les utilisateurs et vérifier l’accès aux réservations
  - [TypeScript](typescript/authorization.md)
  - [Python](python/authorization.md)

## Référence de l’API

### Core

- Outils
  - [TypeScript](reference/typescript-tools.md)
  - [Python](reference/python-tools.md)
- Agents
  - [TypeScript](reference/typescript-agent.md)
  - [Python](reference/python-agent.md)
- Stockage
  - [TypeScript](reference/typescript-storage.md)
  - [Python](reference/python-storage.md)
- Approbation
  - [TypeScript](reference/typescript-approval.md)
  - [Python](reference/python-approval.md)
- Entrées et sorties
  - [TypeScript](reference/typescript-inputs.md)
  - [Python](reference/python-inputs.md)
- Modèles et vérificateurs
  - [TypeScript](reference/typescript-models.md)
  - [Python](reference/python-models.md)
- [Erreurs](reference/errors.md#when-a-turn-stops)
- [Contexte et limites](reference/context.md)
- [Journalisation](reference/logging.md)

### MCP

- Créer un serveur et enregistrer des outils
  - [TypeScript](reference/typescript-mcp.md)
  - [Python](reference/python-mcp.md)
- Configurer OAuth
  - [TypeScript](typescript/authorization.md#protect-the-mcp-server-with-oauth)
  - [Python](python/authorization.md#protect-the-mcp-server-with-oauth)

### HTTP

- [Protocole HTTP](reference/http.md)

### Adaptateurs

- Fournisseurs de modèles
  - [TypeScript](reference/typescript-model-providers.md)
  - [Python](reference/python-model-providers.md)
- Adaptateurs de stockage
  - [TypeScript](reference/typescript-storage-adapters.md)
  - [Python](reference/python-storage-adapters.md)

### Référence du SDK

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

## Exemples

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- Réservations
  - [TypeScript](../examples/typescript/booking.mts)
  - [Python](../examples/python/booking.py)
- Serveur et client MCP
  - [TypeScript](examples/typescript-mcp.md)
  - [Python](examples/python-mcp.md)
- [Chat depuis un navigateur](examples/http.md)
- Stockage
  - SQLite
    - [TypeScript](examples/typescript-storage.md)
    - [Python](examples/python-storage.md)
  - [Redis et Valkey](../examples/storage/README.md#redis-and-valkey)
  - [Cloudflare Durable Objects](../examples/storage/README.md#cloudflare-durable-objects)
- [NestJS et PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Concepts

- [Pourquoi j’ai créé Agent Inside](concepts/motivation.md)
- [Un outil, trois usages](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Normes](concepts/standards.md)
- [Bancs d’essai](concepts/benchmarks.md)

## Guides de migration

- [Migrer les fils enregistrés](migration.md)
- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Environnements pris en charge

- TypeScript
  - Le SDK est distribué sous forme de modules ES (ESM).
  - L’exécution d’un agent requiert WebAssembly.
- Python
  - CPython standard 3.12 ou version ultérieure
  - Paquets wheel précompilés
    - Linux avec glibc 2.17 ou version ultérieure (x86-64 ou arm64)
    - macOS 11 ou version ultérieure (arm64)
    - Windows (x86-64)
