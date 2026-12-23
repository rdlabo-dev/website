---
title: "Python Aperçu et approbation"
sourceRevision: 94955e8ba0c4c4eb0ec450285dd20cea874f889fc42f9789806e550512f7ecd5
---

Utilisez un fil pour que le SDK attende l’approbation et revérifie l’offre. Un formulaire peut appeler la même action que celle enregistrée pour le chat et MCP.

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview=False` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

## Définir une action

Cette réservation accepte une à quatre personnes. Ici, `context` est votre service de réservation authentifié. `quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les changements.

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
def update(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

L’identifiant d’outil `booking.update` reste fixe. Chaque offre du fil reçoit son propre `action_id` et porte la `revision` approuvée.

Si `revision` ou `action_id` n’a pas de valeur par défaut, `preview=False` lève `TypeError` avant l’exécution.
Pour les actions d’agent et MCP, déclarez `context`, `revision` et `action_id` comme paramètres exclusivement nommés. Associez tout champ métier nommé `action_id` à un argument distinct de l’outil.

À la validation, `change` doit vérifier l’accès, le nombre de convives et la révision approuvée et enregistrer au plus une fois par identifiant d’action, le tout de façon atomique.

## Stockage des fils

Utilisez un stockage persistant pour l’approbation. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation. Ces méthodes enregistrent les instantanés en texte JSON.

```python
import json
from contextlib import asynccontextmanager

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

Le SDK passe un objet instantané à `save`. Renvoyez l’objet décodé depuis `load` ou `None` pour un nouveau fil. Maintenez un verrou exclusif par fil commun à tous les processus de travail. Chaque sauvegarde doit être validée avant de rendre la main, y compris celle qui consigne la prise en charge avant l’exécution de l’action. Une transaction unique couvrant toute la durée du verrou retarderait cette validation.

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

## Appeler une action comme fonction

Passez les valeurs JSON brutes avec les noms de paramètres Python. Pour un modèle Pydantic imbriqué, passez le dictionnaire d’origine afin que chaque aperçu valide une fois la même entrée. Utilisez des alias de validation uniques de type chaîne. L’enveloppe réserve `approve`, `reject`, `storage`, `version`, `preview` et `approval_timeout_ms` aux options de l’hôte. Elle refuse aussi les anciens paramètres `hash` et `expected_version`. Si le nom transmis correspond, utilisez un alias de champ. Renvoyez la décision à la même fonction avec un contexte authentifié à jour et un stockage limité au même client.

```python
result = await update(4, context=context, storage=storage)
while result.status == "pending":
    if await confirm_in_app(result):
        result = await update(approve=result.action_id, context=context, storage=storage)
    else:
        result = await update(reject=result.action_id, context=context, storage=storage)
```

Si le prix change, présentez les nouvelles conditions et demandez une nouvelle décision. La fonction utilise par défaut son identifiant d’outil comme version du contrat. Si vous définissez `version`, passez la même valeur pour la vérification, la décision et `update.restore`.

## Demander une approbation depuis un formulaire

Lors de la **vérification**, ne passez que les champs métier modifiés. Construisez les options de décision dans l’hôte authentifié après un choix explicite. Ne transmettez jamais comme options le corps d’une requête ou la sortie d’un modèle. L’identifiant d’action désigne une offre sans conférer de droit.

```python
offer = await update(form.values()["guests"], context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

Conservez l’identifiant du fil et l’identifiant d’action affiché dans la session autorisée. Utilisez la [fonction ci-dessus](#call-an-action-as-a-function) pour les décisions. Le gestionnaire de chat intégré accepte les requêtes de chat. Un formulaire peut utiliser sa propre route sans modèle.

### Définir le délai d’approbation

Les offres expirent par défaut après **15 minutes**. Pour un délai de cinq minutes, passez `approval_timeout_ms=5 * 60 * 1000`
avec `context` dans `update`, `agent.run` ou les options `handle` de l’hôte. Utilisez un nombre entier positif de millisecondes.
Fixez le délai lors de la proposition. La décision ne peut pas le modifier.
Le délai commence à l’émission de l’offre. La restauration conserve l’échéance. Si les conditions changent, la nouvelle offre bénéficie
du même délai et requiert une nouvelle décision. L’exécution suivante reprend le délai par défaut sauf nouvelle configuration.

### Modifier une offre

Pour abandonner une offre et vérifier les modifications, refusez d’abord l’action portant l’identifiant affiché. Un message dans le chat laisse à lui seul l’offre en attente. Utilisez un contexte à jour pour chaque opération. Le SDK capture les arguments modifiés au début du traitement. Avant de poursuivre les modifications, attendez la fin de la coroutine ou planifiez son exécution.

```python
if offer.status == "pending":
    discarded = await update(reject=offer.action_id, context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update(form.values()["guests"], context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

Si le refus échoue ou reste incertain, arrêtez-vous et restaurez le fil initial. Après une nouvelle proposition, remplacez l’identifiant de fil enregistré dans la session autorisée et [demandez une nouvelle décision](#confirm-or-decline).

<a id="from-a-question-to-a-confirmed-change"></a>

## Demander une approbation dans le chat

Pour « Combien pour quatre ? », enregistrez une [consultation de prix](../../test/booking.py) en plus de l’action. Le modèle peut demander le prix sans créer d’offre. Seule la personne qui décide voit l’aperçu d’approbation.

Dans la fonction asynchrone, utilisez le client de modèle ouvert et le contexte de réservation autorisé.
```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, version="booking-v1")
offer = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## Demander une approbation via MCP

[Recueillez la décision dans l’hôte authentifié](mcp.md#approve-a-change-in-the-host). Réutilisez les outils, le stockage et la version du contrat. Enregistrez les identifiants du fil et de l’action avant d’interroger le client pour que l’application puisse récupérer une offre modifiée ou une réponse perdue.

## Confirmer ou refuser

Pour un formulaire, remplacez `agent.run` par `update` ci-dessous. Dans le chat, `confirm_in_app` représente votre interface. Affichez la cible, les modifications, les avertissements et l’échéance. Attendez un oui ou un non explicite pour chaque offre. Recréez le contexte authentifié à chaque requête. Conservez l’`action_id` affiché avec l’identifiant du fil pour la [récupération](../guides/recovery.md).

```python
result = offer
while result.status == "pending":
    approved = await confirm_in_app(result)
    result = await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.status == "executed"` confirme l’enregistrement d’une modification.

## Récupérer une écriture au résultat incertain

Après une déconnexion, revérifiez le client et la réservation et utilisez un contexte à jour. Utilisez `update.restore` pour un formulaire ou `agent.restore` pour le chat. Restaurez le fil enregistré avant d’envisager une nouvelle tentative.

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

Si un aperçu reste en attente, reprenez la même boucle de décision avec le résultat restauré. Pour `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

## Séparer la notification d’opération du chat

N’affichez un succès que pour `executed`. Si l’actualisation de l’enregistrement échoue, répétez uniquement la lecture.

```python
if result.status == "executed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## Préparer une modification dans un formulaire existant

L’utilisateur peut modifier une valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Le formulaire appelle directement la fonction avec les valeurs modifiées.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if isinstance(draft.output, update.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.py) · [Stockage SQLite](../../test/worker.py) · [Approbation du formulaire](../../test/direct.py) · [Tests de redémarrage](../../test/journey.py)
