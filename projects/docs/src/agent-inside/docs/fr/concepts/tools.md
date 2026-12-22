---
title: "Un outil, trois usages"
sourceRevision: 7b0aa4b835e461d0209b7639b1442c9368242692cc293411001eb55a23c00829
---

Votre service de réservation tient déjà compte des horaires d’ouverture, du nombre de convives et des réservations existantes. Comment utiliser ces mêmes règles dans le chat et avec MCP ?

## Nommer l’opération

Un outil `tables` décrit la recherche, vérifie le nombre de convives et renvoie les horaires disponibles. Pour quatre personnes, son gestionnaire appelle `venue.findTables(4)` en TypeScript ou `venue.find_tables(4)` en Python. Votre service détermine toujours quelles tables sont libres.

## Qui fournit les arguments ?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| Appelant | Qui fournit `guests` ? | Quand la recherche s’exécute-t-elle ? |
| --- | --- | --- |
| Application | Votre code transmet le nombre de convives du formulaire. | Quand votre code appelle `tables`. |
| Chat intégré | Le modèle déduit `4` de « Une table pour quatre ? » | Quand [Agent Harness](agent-loop.md) accepte l’appel proposé. |
| MCP | Le client envoie `{"guests": 4}`. | Quand le serveur reçoit un appel d’outil autorisé. |

## Et pour les modifications ?

La même action `update` peut modifier une réservation depuis un formulaire, le chat ou MCP. Par défaut, un appel direct applique la modification immédiatement. Utilisez cette méthode si votre application gère déjà la confirmation.

Pour obtenir une [approbation dans un fil](../guides/approval.md), soumettez une proposition à un agent ou exposez l’action via MCP. Même un formulaire peut utiliser `agent.run(proposal)` sans modèle.

## Ce qui reste dans l’application

Modifiez les règles de placement une seule fois dans le service. Les trois appelants obtiennent les nouvelles disponibilités.

Pour une réservation privée, l’application identifie l’appelant et fournit un service limité à cette réservation. L’outil détermine les champs renvoyés. L’application reste responsable du montage et de la [protection du point de terminaison MCP](../guides/authorization.md).

[API des outils TypeScript](../typescript/README.md) · [API des outils Python](../python/README.md)
