---
title: "TypeScript Aperçu et approbation"
sourceRevision: 41c26a61889ef64f6c2281595457984d780ec4f3888c6916db2fc5f81afeae92
---

Utilisez un fil pour que le SDK attende l’approbation et revérifie l’offre. Un formulaire peut appeler la même action que celle enregistrée pour le chat et MCP.

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview: false` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

Pour les [diagnostics](../guides/context.md#observing-calls), passez `logger` à chaque appel direct de l’action, y compris pour l’approbation, le refus et `restore`. Le SDK ne l’enregistre pas avec l’offre.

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
  preview({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    if (!actionId) throw new Error('Approval required')
    return context.change(guests, revision, actionId)
  },
})

const bookingTools = { update }
```

L’identifiant d’outil `booking.update` reste fixe. Chaque offre du fil reçoit son propre `actionId` et porte la `revision` approuvée.

Ce gestionnaire exige une révision approuvée. Un gestionnaire autorisant l’exécution immédiate doit gérer l’absence des deux champs.

À la validation, `change` doit vérifier l’accès, le nombre de convives et la révision approuvée et enregistrer au plus une fois par identifiant d’action, le tout de façon atomique.

## Stockage des fils

Utilisez un stockage persistant pour l’approbation. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation. Ces méthodes enregistrent les instantanés en texte JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Le SDK passe une chaîne opaque à `save`. Renvoyez `undefined` depuis `load` pour un nouveau fil. Maintenez un verrou exclusif par fil commun à tous les processus de travail. Chaque sauvegarde doit être validée avant de rendre la main, y compris celle qui consigne la prise en charge avant l’exécution de l’action. Une transaction unique couvrant toute la durée du verrou retarderait cette validation.

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

## Appeler une action comme fonction

Renvoyez la décision à la même fonction avec un contexte authentifié à jour et un stockage limité au même client.

```ts
let result = await update({ guests: 4 }, { context, storage })
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = approved
    ? await update({ approve: result.actionId, context, storage })
    : await update({ reject: result.actionId, context, storage })
}
```

Si le prix change, présentez les nouvelles conditions et demandez une nouvelle décision. La fonction utilise par défaut son identifiant d’outil comme version du contrat. Si vous définissez `version`, passez la même valeur pour la vérification, la décision et `update.restore`.

## Demander une approbation depuis un formulaire

Lors de la **vérification**, ne passez que les champs métier modifiés. Construisez les options de décision dans l’hôte authentifié après un choix explicite. Ne transmettez jamais comme options le corps d’une requête ou la sortie d’un modèle. L’identifiant d’action désigne une offre sans conférer de droit.

```ts
let offer = await update({ guests: form.values().guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Conservez l’identifiant du fil et l’identifiant d’action affiché dans la session autorisée. Utilisez la [fonction ci-dessus](#call-an-action-as-a-function) pour les décisions. Le gestionnaire de chat intégré accepte les requêtes de chat. Un formulaire peut utiliser sa propre route sans modèle.

### Définir le délai d’approbation

Les offres expirent par défaut après **15 minutes**. Pour un délai de cinq minutes, passez `approvalTimeoutMs: 5 * 60 * 1000`
avec `context` dans `update`, `agent.run` ou les options `handle` de l’hôte. Utilisez un nombre entier positif de millisecondes.
Fixez le délai lors de la proposition. La décision ne peut pas le modifier.
Le délai commence à l’émission de l’offre. La restauration conserve l’échéance. Si les conditions changent, la nouvelle offre bénéficie
du même délai et requiert une nouvelle décision. L’exécution suivante reprend le délai par défaut sauf nouvelle configuration.

### Modifier une offre

Pour abandonner une offre et vérifier les modifications, refusez d’abord l’action portant l’identifiant affiché. Un message dans le chat laisse à lui seul l’offre en attente. Utilisez un contexte à jour pour chaque opération. Le SDK capture les arguments modifiés au début du traitement.

```ts
if (offer.status === 'pending') {
  const discarded = await update({ reject: offer.actionId, context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await update({ guests: form.values().guests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Si le refus échoue ou reste incertain, arrêtez-vous et restaurez le fil initial. Après une nouvelle proposition, remplacez l’identifiant de fil enregistré dans la session autorisée et [demandez une nouvelle décision](#confirm-or-decline).

<a id="from-a-question-to-a-confirmed-change"></a>

## Demander une approbation dans le chat

Pour « Combien pour quatre ? », enregistrez une [consultation de prix](../../test/booking.ts) en plus de l’action. Le modèle peut demander le prix sans créer d’offre. Seule la personne qui décide voit l’aperçu d’approbation.

Utilisez votre modèle configuré et le contexte de réservation autorisé.
```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, version: 'booking-v1' })
const offer = await agent.run('Change my booking to four.', { context, storage })
```

## Demander une approbation via MCP

[Recueillez la décision dans l’hôte authentifié](mcp.md#approve-a-change-in-the-host). Réutilisez les outils, le stockage et la version du contrat. Enregistrez les identifiants du fil et de l’action avant d’interroger le client pour que l’application puisse récupérer une offre modifiée ou une réponse perdue.

## Confirmer ou refuser

Pour un formulaire, remplacez `agent.run` par `update` ci-dessous. Dans le chat, `confirmInApp` représente votre interface. Affichez la cible, les modifications, les avertissements et l’échéance. Attendez un oui ou un non explicite pour chaque offre. Recréez le contexte authentifié à chaque requête. Conservez l’`actionId` affiché avec l’identifiant du fil pour la [récupération](../guides/recovery.md).

```ts
let result = offer
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = await agent.run(approved ? { approve: result.actionId, context, storage } : { reject: result.actionId, context, storage })
}
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.status === 'executed'` confirme l’enregistrement d’une modification.

## Récupérer une écriture au résultat incertain

Après une déconnexion, revérifiez le client et la réservation et utilisez un contexte à jour. Utilisez `update.restore` pour un formulaire ou `agent.restore` pour le chat. Restaurez le fil enregistré avant d’envisager une nouvelle tentative.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Si un aperçu reste en attente, reprenez la même boucle de décision avec le résultat restauré. Pour `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

## Séparer la notification d’opération du chat

N’affichez un succès que pour `executed`. Si l’actualisation de l’enregistrement échoue, répétez uniquement la lecture.

```ts
if (result.status === 'executed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Préparer une modification dans un formulaire existant

L’utilisateur peut modifier une valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Le formulaire appelle directement la fonction avec les valeurs modifiées.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.ts) · [Stockage SQLite](../../test/worker.mjs) · [Approbation du formulaire](../../test/direct.mjs) · [Parcours applicatifs](../../test/app-journeys.mjs)
