---
title: "Implémenter l’approbation · Python"
sourceRevision: d23b216358d84be68cc1f5a8c126f3fb70b796cdd4b82da53fed55bcee9e4118
---

Une action peut commencer dans le chat ou dans un formulaire. Dans les deux cas, l’utilisateur peut examiner l’offre avant que l’application enregistre quoi que ce soit.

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

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: Guests, *, context, revision=None, action_id=None) -> Receipt:
    """Change the number of guests on my booking"""
    if revision is None and action_id is None:
        approval = context.approval
        revision, action_id = approval.revision, approval.action_id
    if not revision or not action_id:
        raise ValueError("Missing approval")
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Utilisez le même outil pour un formulaire, le chat et MCP. Lors d’un enregistrement direct, le service authentifié fournit dans `context.approval` la valeur approuvée de `revision` et un `action_id` stable pour cet envoi. Lisez ces valeurs dans votre propre registre d’approbation. Ne les déduisez jamais de l’empreinte des données d’entrée. Les appels de l’agent et de MCP fournissent les deux valeurs via le processus d’approbation géré par le SDK.

Passez `context`, `revision` et `action_id` uniquement par mot-clé. Associez tout champ métier nommé `action_id` à un argument d’outil distinct.

Lors de la validation, `change` doit vérifier les droits, le nombre de convives et la révision approuvée, puis enregistrer la modification au plus une fois par identifiant d’action, le tout de façon atomique. Lors de la récupération, `receipt` renvoie le reçu correspondant, `not_executed` si l’écriture ne pourra jamais être validée ou `unknown` si le résultat est incertain.

## Stockage des fils

Les actions des agents et de MCP nécessitent un stockage persistant des fils. Les [appels directs](README.md#preview-and-save-on-one-endpoint) peuvent s’en passer. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation concernée. Ces méthodes enregistrent les instantanés sous forme de texte JSON.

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

## De la question à la modification confirmée

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

Le modèle peut demander une estimation via `preview_in_chat`. Utilisez `preview` si seule la personne qui confirme la modification doit voir l’offre.

Dans votre fonction asynchrone, utilisez le client du modèle déjà ouvert et le contexte de réservation autorisé. Affichez le devis et attendez le message suivant. La réservation reste pour deux personnes.

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What would four guests cost?", context=context)
```

Ne transmettez le message du client au même fil que s’il demande une modification. `confirm_in_app` représente votre interface utilisateur. Affichez chaque fois l’aperçu complet et attendez un oui ou un non explicite.

```python
result = await thread.run("Change my booking to four.", context=context)
while result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await thread.resume(action_id=result.action_id, approved=approved, context=context)
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.action_status == "completed"` confirme l’enregistrement de la modification.

### Rouvrir le fil après la perte d’une réponse

Enregistrez `thread.id` dans la session autorisée avant d’afficher une offre. Après une déconnexion, vérifiez à nouveau le client et la réservation et utilisez un contexte à jour. Restaurez le fil enregistré avant d’envisager un nouvel essai.

```python
reopened = agent.thread(id=saved_thread_id)
pending = await reopened.restore(context=context)
```

Si un aperçu est toujours en attente, reprenez la même boucle de décision avec `reopened` et le résultat restauré. En cas de `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

## Préparer une modification dans un formulaire existant

L’utilisateur peut modifier la valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Un autre agent, sans modèle, propose l’action modifiée.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if draft.output is not None:
        form.fill(draft.output.model_dump())

# On Review, with the edited form values
actions = Agent(tools=booking_tools, storage=storage, version="booking-v1")

async def review(form, context):
    return await actions.run({"name": "update", "args": form.values()}, context=context)
```

Appelez `await fill_draft(model, form)` pour remplir le formulaire et `offer = await review(form, context)` lors du choix de **Vérifier**. Rouvrez le fil renvoyé pour reprendre ou restaurer l’offre. Affichez l’aperçu complet et attendez une décision explicite.

## Modifier une offre et actualiser l’écran

Pour abandonner une offre et vérifier les modifications, refusez d’abord l’action portant l’identifiant affiché. Un message dans le chat laisse à lui seul l’offre en attente. Utilisez un contexte à jour pour chaque opération. Le SDK capture les arguments modifiés au début du traitement. Avant de poursuivre les modifications, attendez la fin de la coroutine ou planifiez son exécution.

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## Séparer la notification d’opération du chat

Utilisez `finish_reason` pour le tour et `action_status` pour l’écriture. Si l’actualisation de l’enregistrement échoue, réessayez uniquement la lecture.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.py) · [Stockage SQLite](../../test/worker.py) · [Approbation du formulaire](../../test/direct.py) · [Tests de redémarrage](../../test/journey.py)
