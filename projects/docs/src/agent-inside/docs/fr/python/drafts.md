---
title: "Approbation et reprise"
sourceRevision: 141c66126dc550d712b9e6d04d1ea0dd2951fe37e6a3bb4217d5f371b9d5fd55
---

Un [formulaire modifiable](#draft-a-change-in-an-existing-form) et une [demande dans le chat](#from-a-question-to-a-confirmed-change) nécessitent tous deux [un stockage à portée limitée et un service qui conserve les reçus](../concepts/approval.md#what-the-host-guarantees). Les exemples ci-dessous sont extraits de gestionnaires asynchrones. L’application fournit le formulaire, le contexte authentifié et le stockage.

## Préparer une modification dans un formulaire existant

Un agent sans accès aux outils prépare un brouillon dans un formulaire modifiable. Un autre agent, sans modèle, soumet à approbation les valeurs modifiées par le client. Ne réutilisez le schéma d’entrée de l’action que si la validation conserve ces valeurs. Sinon, utilisez un schéma de formulaire sans transformation et appliquez les transformations une seule fois, à la proposition de la modification.

```python
from agent_inside import Agent
from booking import booking_tools, update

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

Placez `test` sur le chemin des modules. Appelez `await fill_draft(model, form)` pour remplir le formulaire et `offer = await review(form, context)` lors du choix de **Vérifier**. Rouvrez le fil renvoyé pour reprendre ou restaurer l’offre. Affichez l’aperçu complet et attendez une décision explicite.

[Exécutez l’exemple de formulaire](../../test/direct.py) avec `npm test`. Il restaure l’offre modifiée et vérifie que l’approbation enregistre la modification une seule fois.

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

## De la question à la modification confirmée

Utilisez `preview` pour la confirmation seule. Choisissez `preview_in_chat` si le modèle peut voir une estimation en lecture seule. Les deux renvoient une valeur privée `revision` que le service vérifie à la validation de la transaction.

Affichez le devis et passez la réponse réelle du client dans `guest_message`. Enregistrez l’identifiant du fil dans la session autorisée et reconstruisez `context` à la réouverture. L’application fournit `model`, `storage` et l’interface de confirmation.

Utilisez un gestionnaire de contexte asynchrone qui fournit une ligne avec `load` et `save`. Chaque sauvegarde doit être validée avant de rendre la main.

[Outils de réservation](../../test/booking.py) · [Hôte SQLite](../../test/worker.py). Exécutez le code avec `test` sur le chemin des modules Python.

```python
from agent_inside import Agent
from booking import booking, booking_tools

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

En cas de perte de la réponse, [restaurez le fil d’origine](../concepts/recovery.md) avant de réessayer. Si les conditions changent, présentez la nouvelle offre et attendez une nouvelle décision. Utilisez toujours l’identifiant d’action affiché avec l’offre.

Dans les actions Python, `action_id` est un argument de l’hôte passé uniquement par mot-clé, comme `context` et `revision`. Si un champ métier distinct porte le même nom, renommez-le dans l’outil et associez-le à la fonction existante.

## Séparer la notification d’opération du chat

Utilisez `finish_reason` pour le tour et `action_status` pour l’écriture. [Vérifiez le résultat](../concepts/recovery.md) avant d’annoncer la réussite. Si l’actualisation de l’enregistrement échoue, réessayez uniquement la lecture.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(booking(context=context))
```

Voir les [tests de redémarrage](../../test/journey.py) pour la reprise après perte de la réponse.
