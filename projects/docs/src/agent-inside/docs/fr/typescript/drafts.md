---
title: "Approbation et reprise"
sourceRevision: 05e2392f17f7b72cf8fa829b55e33e4a36b7839ceb623603c55693b2f980dd5c
---

Un [formulaire modifiable](#draft-a-change-in-an-existing-form) et une [demande dans le chat](#from-a-question-to-a-confirmed-change) nécessitent tous deux [un stockage à portée limitée et un service qui conserve les reçus](../concepts/approval.md#what-the-host-guarantees). Les exemples ci-dessous sont extraits de gestionnaires asynchrones. L’application fournit le formulaire, le contexte authentifié et le stockage.

## Préparer une modification dans un formulaire existant

Un agent sans accès aux outils prépare un brouillon dans un formulaire modifiable. Un autre agent, sans modèle, soumet à approbation les valeurs modifiées par le client. Ne réutilisez le schéma d’entrée de l’action que si la validation conserve ces valeurs. Sinon, utilisez un schéma de formulaire sans transformation et appliquez les transformations une seule fois, à la proposition de la modification.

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

Rouvrez le fil renvoyé pour reprendre ou restaurer l’offre. Affichez l’aperçu complet et attendez une décision explicite.

[Exécutez l’exemple de formulaire](../../test/direct.mjs) avec `npm test`. Il restaure l’offre modifiée et vérifie que l’approbation enregistre la modification une seule fois.

## Modifier une offre et actualiser l’écran

Pour abandonner une offre et vérifier les modifications, refusez d’abord l’action portant l’identifiant affiché. Un message dans le chat laisse à lui seul l’offre en attente. Utilisez un contexte à jour pour chaque opération. Le SDK capture les arguments modifiés au début du traitement.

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

Affichez le devis et passez la réponse réelle du client dans `guestMessage`. Enregistrez l’identifiant du fil dans la session autorisée et reconstruisez `context` à la réouverture. L’application fournit `model`, `storage` et l’interface de confirmation.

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
