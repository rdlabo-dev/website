---
title: "Implémenter l’approbation · TypeScript"
sourceRevision: 6838647a6ba0717379bd2fb606b99f876b95dc70a67838d13748440a1cbaf9e4
---

Une action peut commencer dans le chat ou dans un formulaire. Dans les deux cas, l’utilisateur peut examiner l’offre avant que l’application enregistre quoi que ce soit.

## Définir une action

Ici, `context` est le service de réservation authentifié (`Booking`). `quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les modifications.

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

```ts
import { tool, type ToolContext } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute: ({ guests }, { context, revision, actionId }) =>
    context.change(guests, revision, actionId),
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Lors de la validation de la transaction, `change` doit vérifier les droits et la révision approuvée et limiter l’enregistrement à une fois par identifiant d’action, le tout de manière atomique. À la reprise, `receipt` renvoie le reçu correspondant, `not_executed` si l’écriture ne pourra jamais être validée, ou `unknown` si le résultat est incertain.

## De la question à la modification confirmée

Le modèle peut demander une estimation via `previewInChat`. Utilisez `preview` si seule la personne qui confirme doit voir l’offre. Utilisez un stockage persistant avec un verrou exclusif par fil. Implémentez `withLock`, `load` et `save`. Validez chaque sauvegarde avant de rendre la main.

Affichez le devis. Passez le message suivant du client dans `guestMessage`, puis affichez toute offre obtenue dans votre interface de confirmation. Enregistrez l’identifiant du fil dans la session autorisée et obtenez un contexte à jour à la réouverture.

```ts
import { createAgent } from '@agent-inside/core'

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

Liez la décision à l’identifiant d’action affiché à l’écran. Si les conditions changent, montrez le nouvel aperçu et attendez une nouvelle décision. Si la réponse se perd, restaurez le fil initial avant de proposer de réessayer.

## Préparer une modification dans un formulaire existant

L’utilisateur peut modifier la valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Un autre agent, sans modèle, propose l’action modifiée.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Lors de la vérification, avec les valeurs modifiées du formulaire
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Rouvrez le fil renvoyé pour reprendre ou restaurer l’offre. Affichez l’aperçu complet et attendez une décision explicite.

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

## Séparer la notification d’opération du chat

Utilisez `finishReason` pour le tour et `actionStatus` pour l’écriture. Si l’actualisation de l’enregistrement échoue, réessayez uniquement la lecture.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../concepts/approval.md#what-the-host-guarantees) · [Reprise](../concepts/recovery.md)

[Tarification](../../test/booking.ts) · [Stockage SQLite](../../test/worker.mjs) · [Approbation du formulaire](../../test/direct.mjs) · [Parcours applicatifs](../../test/app-journeys.mjs)
