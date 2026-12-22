---
title: "Implémenter l’approbation · Python"
sourceRevision: 9c649b7b10a19c6bd7d512fb58450538c4fc9fa0d5f643a979cdd1d4fba000be
---

Une action peut commencer dans le chat ou dans un formulaire. Dans les deux cas, l’utilisateur peut examiner l’offre avant que l’application enregistre quoi que ce soit.

## Définir une action

Ici, `context` est le service de réservation authentifié. `quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les modifications.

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
from typing import Literal, TypedDict
from agent_inside import tool

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: int, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: int, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Lors de la validation de la transaction, `change` doit vérifier les droits et la révision approuvée et limiter l’enregistrement à une fois par identifiant d’action, le tout de manière atomique. À la reprise, `receipt` renvoie le reçu correspondant, `not_executed` si l’écriture ne pourra jamais être validée, ou `unknown` si le résultat est incertain.

## De la question à la modification confirmée

Le modèle peut demander une estimation via `preview_in_chat`. Utilisez `preview` si seule la personne qui confirme doit voir l’offre. Utilisez un stockage persistant avec un verrou exclusif par fil. Fournissez un gestionnaire de contexte asynchrone qui donne accès à une ligne avec `load` et `save`. Validez chaque sauvegarde avant de rendre la main.

Affichez le devis. Passez le message suivant du client dans `guest_message`, puis affichez toute offre obtenue dans votre interface de confirmation. Enregistrez l’identifiant du fil dans la session autorisée et obtenez un contexte à jour à la réouverture.

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What if I changed my booking to four?", context=context)
# Only on the guest’s next message, after displaying the quote
offer = await thread.run(guest_message, context=context)

reopened = agent.thread(id=thread.id)
result = await reopened.restore(context=context)

if result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await reopened.resume(action_id=result.action_id, approved=approved, context=context)
if result.action_status == "completed":
    context.receipt(result.action_id)
```

Liez la décision à l’identifiant d’action affiché à l’écran. Si les conditions changent, montrez le nouvel aperçu et attendez une nouvelle décision. Si la réponse se perd, restaurez le fil initial avant de proposer de réessayer.

Dans les actions Python, `action_id` est un argument de l’hôte passé uniquement par mot-clé, comme `context` et `revision`. Si un champ métier distinct porte le même nom, renommez-le dans l’outil et associez-le à la fonction existante.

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

[Garanties de stockage et de validation des transactions](../concepts/approval.md#what-the-host-guarantees) · [Reprise](../concepts/recovery.md)

[Tarification](../../test/booking.py) · [Stockage SQLite](../../test/worker.py) · [Approbation du formulaire](../../test/direct.py) · [Tests de redémarrage](../../test/journey.py)
