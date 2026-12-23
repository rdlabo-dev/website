---
title: "Un outil, trois usages"
sourceRevision: 9399149974888e76eeb860a720ce6ab7ee0d09ea06523b242fb566f31bdc8734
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

Votre application définit une seule fois l’action de réservation et la réutilise dans les formulaires, le chat et MCP.
Les exemples l’appellent [`updateBooking`](../typescript/approval.md#define-an-action) en TypeScript et [`update_booking`](../python/approval.md#define-an-action) en Python.
Une action avec aperçu demande par défaut une approbation, même si vous l’appelez comme fonction.

Pour une [approbation dans un fil](../guides/approval.md), appelez la même fonction avec les valeurs modifiées, puis avec la décision du client. Le formulaire n’a besoin d’aucun modèle.

## Ce qui reste dans l’application

Modifiez les règles de placement une seule fois dans le service. Les trois appelants obtiennent les nouvelles disponibilités.

Pour une réservation privée, l’application identifie l’appelant et fournit un service limité à cette réservation. L’outil détermine les champs renvoyés. L’application reste responsable du montage et de la [protection du point de terminaison MCP](../guides/authorization.md).

[API des outils TypeScript](../typescript/tools.md) · [API des outils Python](../python/tools.md)
