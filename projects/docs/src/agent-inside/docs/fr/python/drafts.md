---
title: "Prévisualiser, approuver et récupérer des modifications"
sourceRevision: 37cec7b7d1da604bf0c13593e5463ab33578e3c68cf1822a017158415aae8661
---

Partez d’un [formulaire modifiable](#draft-a-change-in-an-existing-form) ou d’une [demande dans le chat](#from-a-question-to-a-confirmed-change). Les deux nécessitent [un stockage à portée limitée et un service qui conserve les reçus](../concepts/approval.md#what-the-host-guarantees). Les exemples ci-dessous sont extraits de gestionnaires asynchrones. Votre application fournit le formulaire, le contexte authentifié et le stockage.

## Préparer une modification dans un formulaire existant

Un client demande deux places de plus pour une réservation de deux personnes. Donnez au modèle le nombre affiché et réutilisez le schéma d’entrée de l’action pour la réponse. L’agent qui prépare le brouillon n’a aucun outil. Le gestionnaire du formulaire, distinct et sans modèle, ne peut pas relancer la génération en enregistrant une modification. Affichez dans le formulaire le brouillon validé pour quatre personnes. Le client modifie ce nombre à trois et choisit **Vérifier**.

Ne réutilisez un schéma d’entrée que si la validation conserve les valeurs modifiables. Si le schéma transforme une entrée, par exemple en ajoutant l’hôte au nombre de convives, utilisez un schéma de formulaire distinct sans transformation pour le brouillon. Appliquez la transformation une seule fois, à la proposition des valeurs modifiées.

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

Placez `test` sur le chemin des modules. Appelez `await fill_draft(model, form)` pour remplir le formulaire et `offer = await review(form, context)` lors du choix de **Vérifier**. Exécuter une action par son nom démarre un nouveau fil. Rouvrez-le avec l’identifiant renvoyé pour restaurer ou reprendre l’offre. Affichez l’aperçu pour trois personnes avec le nouveau prix. L’approbation n’appelle aucun modèle. Ne reprenez qu’après une décision explicite sur cet aperçu.

[Exécutez l’exemple de formulaire](../../test/direct.py) avec `./check.sh`. Il restaure l’offre et vérifie que l’approbation enregistre trois personnes une seule fois.

## Modifier une offre et actualiser l’écran

Le formulaire peut rester modifiable pendant le chargement du stockage. Une action directe capture ses arguments lorsque le SDK commence à traiter l’appel. Attendez la fin de l’appel ou planifiez la coroutine avant de continuer. Utilisez un contexte autorisé à jour pour chaque opération.

Si l’utilisateur choisit explicitement d’abandonner l’offre pour la modifier, refusez d’abord cette offre. Un nouveau message dans le chat ne suffit pas à établir son intention. Gardez l’offre initiale en attente jusqu’à sa décision.

Pour **Abandonner et vérifier les modifications**, utilisez l’identifiant de l’offre initiale. Un fil sans modèle prend en charge `resume` et `restore`. Ne soumettez les valeurs modifiées via l’agent qu’une fois le refus confirmé.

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

Affichez d’abord le devis. Passez la réponse réelle du client dans `guest_message`. Ne générez jamais son consentement à sa place. Enregistrez l’identifiant du fil dans la session autorisée. Pour rouvrir le fil après redémarrage, utilisez cet identifiant et une nouvelle valeur `context`. L’application fournit `model`, `storage` et l’interface de confirmation.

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
