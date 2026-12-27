---
title: "Référence de l’API d’approbation (Python)"
sourceRevision: 3cfd00bde427cc46fb7b35dcc25794f49de44140d6e5eaa18e324d30bb47b412
---

## Champs de l’aperçu

Renvoyez ces champs dans l’aperçu. La proposition sérialisée ne doit pas dépasser 16 Kio.

| Champ | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `revision` | string | Oui | — | Version privée non vide couvrant toutes les conditions essentielles. Revérifier à la validation. |
| `summary` | string | Oui | — | Description non vide de la modification proposée. |
| `changes` | Objet | Oui | — | Champs publics non vides montrant les effets. |
| `warnings` | Liste de chaînes | Non | Aucune | Afficher chaque avertissement avant de demander une décision. |

### Présenter les modifications à l’utilisateur

`context.quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé. Affichez le résumé, les modifications et les avertissements éventuels. Ici, `total` est en dollars. Voir [tous les champs de l’aperçu](#preview-fields).

```json
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

### Vérifier les conditions approuvées à la validation

Quand vous définissez `update_booking`, le SDK ajoute `update_booking.restore()` pour lire une proposition ou un reçu enregistré. Conservez l’identifiant d’outil `booking.update` et les noms enregistrés à la réouverture des fils. Chaque proposition du fil reçoit un `action_id` unique et porte la `revision` approuvée.

Si `revision` ou `action_id` n’a pas de valeur par défaut, `preview=False` lève `TypeError` avant l’exécution.
Pour les actions via un agent ou MCP, déclarez à la fois `revision` et `action_id` ou omettez les deux. Si vous utilisez ces paramètres ou `context`, exigez qu’ils soient passés par mot-clé. Associez tout champ métier nommé `action_id` à un argument distinct de l’outil.

À la validation, `context.change` doit vérifier l’accès, le nombre de convives et la révision approuvée puis enregistrer au plus une fois par identifiant d’action, le tout de façon atomique. Si la révision change et que le service confirme l’absence d’écriture, le gestionnaire peut lever `VersionConflictError`. Le SDK signale `not_executed` à l’appelant.

Utilisez la même version de contrat pour la demande initiale, la décision et la restauration. Les appels directs utilisent par défaut l’identifiant de l’outil.

## Options de décision et de récupération

Passez les valeurs JSON brutes avec les noms de paramètres Python. Pour les modèles Pydantic imbriqués, passez le dictionnaire initial afin que chaque aperçu valide une fois la même entrée. Utilisez des chaînes uniques comme alias de validation. L’enveloppe réserve `action`, `action_id`, `storage`, `version`, `preview` et `approval_timeout_ms` à l’hôte. Utilisez un alias de champ en cas de conflit avec un nom transmis.

Pour les fonctions et formulaires, utilisez les [options d’appel direct](python-tools.md#direct-call-options). Pour le chat, voir les [arguments de décision](python-agent.md#approve-or-reject-a-proposal) et les [champs du résultat](python-agent.md#result). Pour MCP, voir l’[approbation dans l’hôte](../examples/python-mcp.md#approve-changes-in-the-host).

## Définir le délai d’approbation

Les propositions expirent par défaut après 15 minutes. Pour cinq minutes, passez `approval_timeout_ms=5 * 60 * 1000` avec `context` à `update_booking`, `agent.run` ou aux options `handle` de l’hôte. Utilisez un entier positif en millisecondes.
Fixez la durée à la création de la proposition. Elle ne peut changer à la décision.
Le délai commence à l’émission de la proposition par le SDK. La restauration conserve l’échéance initiale. Si les conditions changent, la nouvelle proposition bénéficie du même délai et exige une nouvelle décision. La requête suivante reprend la durée par défaut sauf nouvelle indication.

## Modifier un formulaire

Partez du [gestionnaire de formulaire](../python/approval.md#request-approval-in-a-form).

[Remplacer une proposition en attente](../python/approval.md#let-users-edit-a-proposal)

### Créer une proposition depuis un formulaire existant

Ici, `form` désigne le formulaire de réservation de l’application. L’utilisateur peut modifier une valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Le formulaire appelle directement la fonction avec les valeurs modifiées.

Réutilisez le schéma d’entrée uniquement si la validation laisse les valeurs modifiables intactes. Sinon, utilisez un schéma de formulaire simple et transformez les valeurs une fois à la création de la proposition.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form, storage):
    draft = await Agent(model).run(
        "Add two more guests", storage=storage, ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form, storage)
```

## Ressources connexes

- [Garanties de stockage et de validation](../python/approval.md#save-changes-in-a-booking-service)
- [Récupération](../python/approval.md#recover-when-no-response-arrives-after-approval)

- [Calcul du prix](../../test/booking.py)
- [Stockage SQLite](../../examples/storage/sqlite_store.py)
- [Approbation par formulaire](../../test/direct.py)
- [Tests de redémarrage](../../test/journey.py)
