---
title: "Implémenter l’approbation · TypeScript"
sourceRevision: fe1786671a4a9670184e673f77c5a1f6bc865fdbbc5ef20300949c888ed6870f
---

Une action peut commencer dans le chat ou dans un formulaire. Dans les deux cas, l’utilisateur peut examiner l’offre avant que l’application enregistre quoi que ce soit.

## Définir une action

Cette réservation accepte une à quatre personnes. Ici, `context` est votre service de réservation authentifié (`Booking`). `quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les changements.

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
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    revision ??= context.approval?.revision
    actionId ??= context.approval?.actionId
    if (!revision || !actionId) throw new Error('Missing approval')
    return context.change(guests, revision, actionId)
  },
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Utilisez le même outil pour un formulaire, le chat et MCP. Lors d’un enregistrement direct, le service authentifié fournit dans `context.approval` la valeur approuvée de `revision` et un `actionId` stable pour cet envoi. Lisez ces valeurs dans votre propre registre d’approbation. Ne les déduisez jamais de l’empreinte des données d’entrée. Les appels de l’agent et de MCP fournissent les deux valeurs via le processus d’approbation géré par le SDK.

Lors de la validation, `change` doit vérifier les droits, le nombre de convives et la révision approuvée, puis enregistrer la modification au plus une fois par identifiant d’action, le tout de façon atomique. Lors de la récupération, `receipt` renvoie le reçu correspondant, `not_executed` si l’écriture ne pourra jamais être validée ou `unknown` si le résultat est incertain.

## Stockage des fils

Les actions des agents et de MCP nécessitent un stockage persistant des fils. Les [appels directs](README.md#preview-and-save-on-one-endpoint) peuvent s’en passer. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation concernée. Ces méthodes enregistrent les instantanés sous forme de texte JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Le SDK passe une chaîne opaque à `save`. Renvoyez `undefined` depuis `load` pour un nouveau fil. Maintenez un verrou exclusif par fil commun à tous les processus de travail. Chaque sauvegarde doit être validée avant de rendre la main, y compris celle qui consigne la prise en charge avant l’exécution de l’action. Une transaction unique couvrant toute la durée du verrou retarderait cette validation.

## De la question à la modification confirmée

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

Le modèle peut demander une estimation via `previewInChat`. Utilisez `preview` si seule la personne qui confirme la modification doit voir l’offre.

Utilisez le modèle configuré et le contexte de réservation autorisé. Affichez le devis et attendez le message suivant. La réservation reste pour deux personnes.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What would four guests cost?', { context })
```

Ne transmettez le message du client au même fil que s’il demande une modification. `confirmInApp` représente votre interface utilisateur. Affichez chaque fois l’aperçu complet et attendez un oui ou un non explicite.

```ts
let result = await thread.run('Change my booking to four.', { context })
while (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await thread.resume({ actionId: result.actionId, approved }, { context })
}
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.actionStatus === 'completed'` confirme l’enregistrement de la modification.

### Rouvrir le fil après la perte d’une réponse

Enregistrez `thread.id` dans la session autorisée avant d’afficher une offre. Après une déconnexion, vérifiez à nouveau le client et la réservation et utilisez un contexte à jour. Restaurez le fil enregistré avant d’envisager un nouvel essai.

```ts
const reopened = agent.thread({ id: savedThreadId })
const pending = await reopened.restore({ context })
```

Si un aperçu est toujours en attente, reprenez la même boucle de décision avec `reopened` et le résultat restauré. En cas de `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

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

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.ts) · [Stockage SQLite](../../test/worker.mjs) · [Approbation du formulaire](../../test/direct.mjs) · [Parcours applicatifs](../../test/app-journeys.mjs)
