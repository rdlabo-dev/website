---
title: "Python Aperçu et approbation"
sourceRevision: 10596c57388832de13da9a68587839f12a11d7195b30064df6e743594c96e103
---

Utilisez un fil pour que le SDK attende l’approbation et revérifie l’offre. Un formulaire peut appeler la même action que celle enregistrée pour le chat et MCP.

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview=False` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

[Exécutez l’exemple complet de réservation](../../examples/python/booking.py) avec `python booking.py` après la [configuration du démarrage rapide](README.md). Saisissez `Approve` ou `Reject` pour voir le nombre d’écritures. Cet exemple garde en mémoire la réservation d’un client pour une seule session séquentielle.

## Définir une action

Renvoyez ces champs dans l’aperçu. L’offre sérialisée ne doit pas dépasser 16 Kio.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `revision` | string | Oui | — | Version privée non vide couvrant toutes les conditions essentielles. Revérifier à la validation. |
| `summary` | string | Oui | — | Description non vide de la modification proposée. |
| `changes` | Objet | Oui | — | Champs publics non vides montrant les effets. |
| `warnings` | Liste de chaînes | Non | Aucune | Afficher chaque avertissement avant de demander une décision. |

Dans `booking.py`, appliquez le décorateur `@tool` du SDK à votre fonction. Cette réservation accepte une à quatre personnes. Ici, `context` est votre service de réservation authentifié. `context.quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les changements.

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```python
from typing import Annotated, Literal, TypedDict
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context):
    return context.quote(guests)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=preview)
def update_booking(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)
```

Dans cet exemple, vous définissez `update_booking`. Le SDK ajoute `update_booking.restore()` pour lire une offre ou un reçu enregistré. L’identifiant d’outil `booking.update` reste fixe. Conservez les noms enregistrés à la réouverture des fils. Chaque offre du fil reçoit son propre `action_id` et porte la `revision` approuvée.

Si `revision` ou `action_id` n’a pas de valeur par défaut, `preview=False` lève `TypeError` avant l’exécution.
Pour les actions d’agent et MCP, déclarez `context`, `revision` et `action_id` comme paramètres exclusivement nommés. Associez tout champ métier nommé `action_id` à un argument distinct de l’outil.

À la validation, `context.change` doit vérifier l’accès, le nombre de convives et la révision approuvée et enregistrer au plus une fois par identifiant d’action, le tout de façon atomique.

## Stockage des fils

| Appel | Valeur de retour | Responsabilité |
| --- | --- | --- |
| `storage(thread_id)` | Gestionnaire de contexte asynchrone | Fournir une ligne sous verrou exclusif du fil partagé entre workers. |
| `await row.load()` | Dictionnaire ou `None` | Lire l’instantané décodé ou signaler un nouveau fil. |
| `await row.save(snapshot)` | `None` | Valider l’instantané avant le retour. |

Utilisez un stockage persistant pour l’approbation. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation. Ces méthodes enregistrent les instantanés en texte JSON.

```python
import json
from contextlib import asynccontextmanager
from database import db

@asynccontextmanager
async def storage(thread_id):
    class Row:
        async def load(self):
            data = await db.read_snapshot(thread_id)
            return None if data is None else json.loads(data)

        async def save(self, snapshot):
            await db.commit_snapshot(thread_id, json.dumps(snapshot))

    async with db.thread_lock(thread_id):
        yield Row()
```

Validez la réservation d’écriture avant d’exécuter l’action. Une transaction couvrant toute la durée du verrou retarderait cette validation.

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

## Appeler une action comme fonction

Passez les valeurs JSON brutes avec les noms de paramètres Python. Pour un modèle Pydantic imbriqué, passez le dictionnaire d’origine afin que chaque aperçu valide une fois la même entrée. Utilisez des alias de validation uniques de type chaîne. L’enveloppe réserve `action`, `action_id`, `storage`, `version`, `preview` et `approval_timeout_ms` aux options de l’hôte. Elle refuse aussi les anciens paramètres `approve`, `reject`, `hash` et `expected_version`. Si le nom transmis correspond, utilisez un alias de champ. Renvoyez la décision à la même fonction avec un contexte authentifié à jour et un stockage limité au même client.

```python
from booking import update_booking

result = await update_booking(4, context=context, storage=storage)
```

Votre application prend le relais. Le module local `booking_ui` affiche l’offre et attend le client. Renvoyez `True` pour **Approuver**, `False` pour **Refuser** ou `None` si le client ferme la boîte de dialogue. Conservez les [identifiants du fil et de l’action](../guides/recovery.md) dans la session autorisée. Cet exemple reste dans une seule session. Entre requêtes, recréez `context` et `storage` pour chaque décision.

```python
from booking_ui import confirm_booking_change

while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await update_booking(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Si le prix change, présentez les nouvelles conditions et demandez une nouvelle décision. La fonction utilise par défaut son identifiant d’outil comme version du contrat. Si vous définissez `version`, passez la même valeur pour la vérification, la décision et `update_booking.restore`.

## Demander une approbation depuis un formulaire

Utilisez l’[action de réservation](#define-an-action) avec le nombre de convives de votre formulaire (`guests`). Lors de la **vérification**, ne passez que les champs métier modifiés. Construisez les options de décision dans l’hôte authentifié après un choix explicite. Ne transmettez jamais comme options le corps d’une requête ou la sortie d’un modèle. L’identifiant d’action désigne une offre sans conférer de droit.

```python
offer = await update_booking(guests, context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

Conservez l’identifiant du fil et l’identifiant d’action affiché dans la session autorisée. Utilisez la [fonction ci-dessus](#call-an-action-as-a-function) pour les décisions. Le gestionnaire de chat intégré accepte les requêtes de chat. Un formulaire peut utiliser sa propre route sans modèle.

### Définir le délai d’approbation

Les offres expirent par défaut après **15 minutes**. Pour un délai de cinq minutes, passez `approval_timeout_ms=5 * 60 * 1000`
avec `context` dans `update_booking`, `agent.run` ou les options `handle` de l’hôte. Utilisez un nombre entier positif de millisecondes.
Fixez le délai lors de la proposition. La décision ne peut pas le modifier.
Le délai commence à l’émission de l’offre. La restauration conserve l’échéance. Si les conditions changent, la nouvelle offre bénéficie
du même délai et requiert une nouvelle décision. L’exécution suivante reprend le délai par défaut sauf nouvelle configuration.

### Modifier une offre

Lorsque le client modifie le nombre de convives, lisez `edited_guests` dans le formulaire. Refusez l’identifiant d’action affiché avant de proposer le nouveau nombre. Un message dans le chat laisse l’offre en attente. Utilisez un contexte à jour à chaque opération. Le SDK capture les arguments modifiés au début du traitement. Attendez la fin de la coroutine ou planifiez-la avant toute autre modification.

```python
if offer.status == "pending":
    discarded = await update_booking(action_id=offer.action_id, action="reject", context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update_booking(edited_guests, context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

Si le refus échoue ou reste incertain, arrêtez-vous et restaurez le fil initial. Après une nouvelle proposition, remplacez l’identifiant de fil enregistré dans la session autorisée et affichez la nouvelle offre. [Envoyez la nouvelle décision à la même fonction](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Demander une approbation dans le chat

Pour « Combien pour quatre ? », enregistrez une [consultation de prix](../../test/booking.py) en plus de l’action. Le modèle peut demander le prix sans créer d’offre. Seule la personne qui décide voit l’aperçu d’approbation.

Dans la fonction asynchrone, utilisez le client de modèle ouvert et le contexte de réservation autorisé.

```python
from agent_inside import Agent
from booking import update_booking

agent = Agent(model, tools=[update_booking], version="booking-v1")
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## Demander une approbation via MCP

[Recueillez la décision dans l’hôte authentifié](mcp.md#approve-a-change-in-the-host). Réutilisez les outils, le stockage et la version du contrat. Enregistrez les identifiants du fil et de l’action avant d’interroger le client pour que l’application puisse récupérer une offre modifiée ou une réponse perdue.

## Confirmer ou refuser

Poursuivez l’[exemple de chat](#request-approval-from-chat) avec son premier résultat, `initial`. Votre interface fournit `confirm_booking_change`. Elle conserve l’identifiant du fil et l’`action_id` affiché pour la [récupération](../guides/recovery.md), affiche la cible, les modifications, les avertissements et l’échéance puis attend un oui ou un non explicite. Renvoyez `True` pour approuver ou `False` pour refuser. Toute autre valeur, y compris `None` si le client ferme la boîte de dialogue, laisse l’offre en attente.

Cet exemple s’exécute dans une seule session authentifiée. Entre requêtes, recréez le contexte du client et le stockage délimité pour chaque décision.

```python
from booking_ui import confirm_booking_change

result = initial
while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await agent.run(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.status == "executed"` confirme l’enregistrement d’une modification.

## Récupérer une écriture au résultat incertain

Après une déconnexion, revérifiez le client et la réservation et utilisez un contexte à jour. Utilisez `update_booking.restore` pour un formulaire ou `agent.restore` pour le chat. Restaurez le fil enregistré avant d’envisager une nouvelle tentative.

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

Si un aperçu reste en attente, reprenez la même boucle de décision avec le résultat restauré. Pour `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

## Séparer la notification d’opération du chat

Si `result.status` vaut `executed`, affichez une confirmation dans l’interface et rechargez la réservation depuis votre service. Si l’actualisation échoue, répétez uniquement la lecture.

## Préparer une modification dans un formulaire existant

Ici, `form` désigne le formulaire de réservation de l’application. L’utilisateur peut modifier une valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Le formulaire appelle directement la fonction avec les valeurs modifiées.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.py) · [Stockage SQLite](../../test/worker.py) · [Approbation du formulaire](../../test/direct.py) · [Tests de redémarrage](../../test/journey.py)
