---
title: "Référence de l’API d’approbation (TypeScript)"
sourceRevision: 132cf4d03102274956bd09901ac85bfdaac96381a95c1ed235c95ebf24572adc
---

## Champs de l’aperçu

Renvoyez ces champs dans l’aperçu. La proposition sérialisée ne doit pas dépasser 16 Kio.

| Champ | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `revision` | string | Oui | — | Version privée non vide couvrant toutes les conditions essentielles. Revérifier à la validation. |
| `summary` | string | Oui | — | Description non vide de la modification proposée. |
| `changes` | Objet | Oui | — | Champs publics non vides montrant les effets. |
| `warnings` | Liste de chaînes | Non | Aucune | Afficher chaque avertissement avant de demander une décision. |

Le résultat public en attente ne contient pas `revision`. Voir l’[exemple de résultat d’aperçu](../typescript/approval.md#preview-the-change).

### Vérifier les conditions approuvées à la validation

Après approbation, le SDK passe `actionId` et `revision` au rappel `execute`. Utilisez la même version de contrat pour la demande initiale, la décision et la restauration. Les appels directs utilisent par défaut l’identifiant de l’outil.

| Condition | État |
| --- | --- |
| Le recalcul de l’aperçu à l’approbation révèle de nouvelles conditions | `pending` avec un nouvel `actionId` |
| Le service détecte un conflit juste avant validation et lève `VersionConflictError` sans écrire | `not_executed` |
| Le service confirme la modification approuvée | `executed` |
| L’utilisateur refuse | `rejected` |
| Impossible de vérifier le résultat de l’écriture | `outcome_unknown` |

## Propriétés de décision et de récupération

Pour les fonctions et formulaires, utilisez les [options d’appel direct](typescript-tools.md#properties-for-direct-calls). Pour le chat, voir les [arguments de décision](typescript-agent.md#approve-or-reject-a-proposal) et les [champs du résultat](typescript-agent.md#result). Pour MCP, voir l’[approbation dans l’hôte](../examples/typescript-mcp.md#approve-changes-in-the-host).

Pour les [diagnostics](logging.md), passez `logger` à chaque appel direct, y compris pour l’approbation, le refus et `restore`. Le SDK ne l’enregistre pas avec la proposition.

## Définir le délai d’approbation

Définissez `approvalTimeoutMs` dans le second argument d’un appel direct à un outil tel que `updateBooking` ou d’un appel à `agent.run()` ou `agent.handle()`.

| Réglage | Comportement |
| --- | --- |
| Type | Entier positif |
| Unité | Millisecondes |
| Valeur par défaut | `900000` (15 minutes) |
| Quand le définir ? | À la création de la proposition. Aucune modification possible à la décision. |
| Début | Quand le SDK émet la proposition |
| Restauration | Conserve l’échéance initiale |
| Nouvelle approbation | Nouveau délai de même durée quand le SDK émet une nouvelle proposition |
| Nouvelle requête | Durée par défaut sauf nouvelle indication |

## Suggérer des valeurs de formulaire avec un modèle

Pour aider à remplir une réservation, utilisez le schéma d’entrée de `updateBooking` comme type de réponse sans enregistrer d’outils. Pour deux personnes, « Ajoutez deux convives » donne `{ guests: 4 }`. Inscrivez cette valeur dans le formulaire. La réservation reste intacte.

Utilisez votre modèle de chat et votre stockage pour `model` et `storage` et le formulaire de réservation de l’application pour `form`. Si la validation transforme les valeurs, définissez un schéma de formulaire séparé et transformez l’entrée une fois à la création de la proposition.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two more guests', {
  storage, ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') {
  form.fill(draft.output)
}
```

Une fois les champs vérifiés et modifiés par l’utilisateur, [créez une proposition à partir des valeurs du formulaire](../typescript/approval.md#request-approval-in-a-form).

## Ressources connexes

- [Garanties de stockage et de validation](../typescript/approval.md#save-changes-in-a-booking-service)
- [Récupération](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Calcul du prix](../../test/booking.ts)
- [Stockage SQLite](../../examples/storage/sqlite.ts)
- [Approbation par formulaire](../../test/direct.mjs)
- [Parcours dans l’application](../../test/app-journeys.mjs)
