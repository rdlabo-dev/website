---
title: "Guide de développement Agent Inside"
sourceRevision: 7a9be0cc97c8563ee072e6a5e30cd41ea0d888641d20ba2df791c85ed2df603d
---

Ce guide présente l’API 0.3. Commencez par une fonction de recherche existante. Utilisez-la dans votre application, dans le chat ou via MCP.

[Ouvrez le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) et sélectionnez **5 personnes** dans **Restaurant**. Seul le créneau de 20 h reste disponible. Passez à **MCP** pour voir les entrées et sorties exposées par l’outil.

## Guides par langage

| Tâche | TypeScript | Python |
| --- | --- | --- |
| Calculer un prix | [Premiers pas](typescript/README.md) | [Premiers pas](python/README.md) |
| Poser une question | [Chat](typescript/README.md#ask-in-chat) | [Chat](python/README.md#ask-in-chat) |
| Prévisualiser et approuver une modification | [Exemple de réservation](typescript/drafts.md) | [Exemple de réservation](python/drafts.md) |
| Passer de la version 0.2 à la version 0.3 | [Migration](typescript/migration.md) | [Migration](python/migration.md) |

## Modèles et sorties structurées

Choisissez un modèle, envoyez des fichiers ou demandez une réponse typée en [TypeScript](typescript/models.md) ou en [Python](python/models.md).

## MCP et autorisation

Exposez les outils de votre choix et vérifiez les appelants en [TypeScript](typescript/mcp.md) ou en [Python](python/mcp.md).

## Poursuivre une conversation

[Choisissez la durée de vie de la conversation](concepts/agent-loop.md#choose-a-conversation-lifetime) selon vos besoins : requête unique, historique de l’application ou fil partagé entre instances.

## Concepts

- [Outils](concepts/tools.md) — Que peut voir et faire l’appelant ?
- [Boucle de l’agent](concepts/agent-loop.md) — Comment une question aboutit-elle à un appel d’outil ?
- [Approbation](concepts/approval.md) — Quelles conditions le client a-t-il acceptées ?
- [Reprise](concepts/recovery.md) — La réservation a-t-elle changé malgré la perte de la réponse ?
