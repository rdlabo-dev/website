---
title: "Prévisualiser, approuver et récupérer des modifications"
sourceRevision: 25ca4de9876bba5c589051eb77c080aaab4efd82a7c429721e41938086615443
---

Partez d’un [formulaire modifiable](#draft-a-change-in-an-existing-form) ou d’une [demande dans le chat](#from-a-question-to-a-confirmed-change). Les deux nécessitent [un stockage à portée limitée et un service qui conserve les reçus](../concepts/approval.md#what-the-host-guarantees). Les exemples ci-dessous sont extraits de gestionnaires asynchrones. Votre application fournit le formulaire, le contexte authentifié et le stockage.

## Préparer une modification dans un formulaire existant

Un client demande deux places de plus pour une réservation de deux personnes. Donnez au modèle le nombre affiché et réutilisez le schéma d’entrée de l’action pour la réponse. L’agent qui prépare le brouillon n’a aucun outil. Le gestionnaire du formulaire, distinct et sans modèle, ne peut pas relancer la génération en enregistrant une modification. Affichez dans le formulaire le brouillon validé pour quatre personnes. Le client modifie ce nombre à trois et choisit **Vérifier**.

Ne réutilisez un schéma d’entrée que si la validation conserve les valeurs modifiables. Si le schéma transforme une entrée, par exemple en ajoutant l’hôte au nombre de convives, utilisez un schéma de formulaire distinct sans transformation pour le brouillon. Appliquez la transformation une seule fois, à la proposition des valeurs modifiées.

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Lors de la vérification, avec les valeurs modifiées du formulaire
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Exécuter une action par son nom démarre un nouveau fil. Rouvrez-le avec l’identifiant renvoyé pour restaurer ou reprendre l’offre. Affichez l’aperçu pour trois personnes avec le nouveau prix. L’approbation n’appelle aucun modèle. Ne reprenez qu’après une décision explicite sur cet aperçu.

[Exécutez l’exemple de formulaire](../../test/direct.mjs) avec `./check.sh`. Il restaure l’offre et vérifie que l’approbation enregistre trois personnes une seule fois.

## Modifier une offre et actualiser l’écran

Le formulaire peut rester modifiable pendant le chargement du stockage. Une action directe capture ses arguments lorsque le SDK commence à traiter l’appel. Utilisez un contexte autorisé à jour pour chaque opération.

Si l’utilisateur choisit explicitement d’abandonner l’offre pour la modifier, refusez d’abord cette offre. Un nouveau message dans le chat ne suffit pas à établir son intention. Gardez l’offre initiale en attente jusqu’à sa décision.

Pour **Abandonner et vérifier les modifications**, utilisez l’identifiant de l’offre initiale. Un fil sans modèle prend en charge `resume` et `restore`. Ne soumettez les valeurs modifiées via l’agent qu’une fois le refus confirmé.

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // Afficher le nouvel aperçu et attendre une autre décision.
  }
}
```

## De la question à la modification confirmée

Utilisez `preview` pour la confirmation seule. Choisissez `previewInChat` si le modèle peut voir une estimation en lecture seule. Les deux renvoient une valeur privée `revision` que le service vérifie à la validation de la transaction.

Affichez d’abord le devis. Passez la réponse réelle du client dans `guestMessage`. Ne générez jamais son consentement à sa place. Enregistrez l’identifiant du fil dans la session autorisée. Pour rouvrir le fil après redémarrage, utilisez cet identifiant et une nouvelle valeur `context`. L’application fournit `model`, `storage` et l’interface de confirmation.

Le stockage implémente `withLock`, `load` et `save`. Chaque sauvegarde doit être validée avant de rendre la main.

[Outils de réservation](../../test/booking.ts) · [Hôte SQLite](../../test/worker.mjs)

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What if I changed my booking to four?', { context })
// Seulement au prochain message du client, après affichage du devis
const offer = await thread.run(guestMessage, { context })

// À la réouverture, une fois que l’hôte a autorisé ce client à utiliser l’identifiant enregistré
const reopened = agent.thread({ id: thread.id })
let result = await reopened.restore({ context })

if (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await reopened.resume({ actionId: result.actionId, approved }, { context })
}
if (result.actionStatus === 'completed') await context.receipt(result.actionId)
```

En cas de perte de la réponse, [restaurez le fil d’origine](../concepts/recovery.md) avant de réessayer. Si les conditions changent, présentez la nouvelle offre et attendez une nouvelle décision. Utilisez toujours l’identifiant d’action affiché avec l’offre.

## Séparer la notification d’opération du chat

Utilisez `finishReason` pour le tour et `actionStatus` pour l’écriture. [Vérifiez le résultat](../concepts/recovery.md) avant d’annoncer la réussite. Si l’actualisation de l’enregistrement échoue, réessayez uniquement la lecture.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await bookingTools.booking({}, { context })
  renderBooking(current)
}
```

Voir les [parcours applicatifs](../../test/app-journeys.mjs) pour des exemples complets avec des données fictives.
