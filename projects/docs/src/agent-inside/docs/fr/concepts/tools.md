---
title: "Un outil, trois usages"
sourceRevision: 01f5f567163a18010a7f12fe48b0a9d1d87a6c5d47e1c4c1cbeb55dc3cc3b780
---

Votre service de réservation vérifie les horaires, le nombre de convives et les réservations existantes pour trouver les tables libres. Comment le chat et MCP peuvent-ils suivre les mêmes règles ?

## Ce que vous pouvez partager

Définissez ce que recherche l’outil `tables`, les nombres de convives acceptés et son résultat. Pour quatre personnes, le service de réservation applique les mêmes règles pour trouver quatre places, quel que soit l’appelant.

## Qui fournit les arguments ?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Booking service"]
```

| Appelant | Comment transmettre `guests` ? | Moment de la recherche |
| --- | --- | --- |
| Application | Le code transmet le nombre de convives du formulaire | À l’appel de `tables` par le code |
| Chat intégré | Le modèle extrait `4` de « Avez-vous une table pour quatre ce soir ? » | Quand [Agent Harness](agent-loop.md) accepte l’appel proposé |
| MCP | Le client envoie `{"guests": 4}` | Quand le serveur reçoit un appel d’outil autorisé |

## Quand un outil effectue des modifications

Supposons que passer de deux à quatre convives porte le total de 100 à 200 $. Chaque interface peut utiliser la même logique pour calculer le nouveau prix et modifier la réservation aux conditions approuvées.

Un formulaire peut afficher la proposition sur un écran de confirmation, le chat dans la conversation. Avec MCP, l’hôte interroge l’utilisateur. Définissez une fois l’exigence d’approbation sur l’outil et la réservation restera inchangée jusqu’à la décision de l’utilisateur, quelle que soit l’interface.

## Ce que gère l’application

Pour une réservation personnelle, l’application identifie l’appelant et vérifie son accès à la réservation. L’outil détermine les champs renvoyés. L’application héberge et [protège](../README.md#mcp) également le point de terminaison MCP.

- [Outils TypeScript](../typescript/tools.md)
- [Outils Python](../python/tools.md)
