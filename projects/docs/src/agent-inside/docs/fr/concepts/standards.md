---
title: "Normes"
sourceRevision: 9ba1de8db7229e608bc7b0e791601a466fa6941334ad3e2fef7a0957af20e23e
---

Un outil valide les valeurs localement. Les modèles et les clients MCP ont aussi besoin d’une description des valeurs qu’ils peuvent envoyer. Agent Inside produit ces deux éléments à partir des [schémas TypeScript](../typescript/README.md#schemas) ou des [annotations Python](../python/README.md#schemas).

Le [point de terminaison de chat](../guides/http.md) utilise Fetch en TypeScript et ASGI en Python. L’application choisit comment authentifier les requêtes et conserver les conversations.

Les clients externes utilisent les [outils MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) et exécutent leur propre boucle d’agent. L’[autorisation MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) gère l’accès aux ressources protégées. L’application vérifie les droits à chaque opération et recueille l’[approbation](approval.md) pour la modification précise.
