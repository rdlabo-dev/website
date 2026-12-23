---
title: "TypeScript Aperçu et approbation"
sourceRevision: 3cb4edf86464c85287868f2c26024ea79f2178613313284af9a01e3513868a9e
---

Utilisez un fil pour que le SDK attende l’approbation et revérifie l’offre. Un formulaire peut appeler la même action que celle enregistrée pour le chat et MCP.

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview: false` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

Pour les [diagnostics](../guides/context.md#observing-calls), passez `logger` à chaque appel direct de l’action, y compris pour l’approbation, le refus et `restore`. Le SDK ne l’enregistre pas avec l’offre.

[Exécutez l’exemple complet de réservation](../../examples/typescript/booking.mts) avec `node booking.mts` après la [configuration du démarrage rapide](README.md). Saisissez `Approve` ou `Reject` pour voir le nombre d’écritures. Cet exemple garde en mémoire la réservation d’un client pour une seule session séquentielle.

## Définir une action

Renvoyez ces champs dans l’aperçu. L’offre sérialisée ne doit pas dépasser 16 Kio.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `revision` | string | Oui | — | Version privée non vide couvrant toutes les conditions essentielles. Revérifier à la validation. |
| `summary` | string | Oui | — | Description non vide de la modification proposée. |
| `changes` | Objet | Oui | — | Champs publics non vides montrant les effets. |
| `warnings` | Liste de chaînes | Non | Aucune | Afficher chaque avertissement avant de demander une décision. |

Dans `booking.ts`, enveloppez le service `Booking` de votre application avec la fonction `tool` du SDK. Cette réservation accepte une à quatre personnes. L’application passe le service authentifié dans `context`. `context.quote(4)` calcule la modification sans l’enregistrer. Gardez `revision` privé et montrez au client le résumé et les changements.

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
import type { Booking } from './booking-service'

export const updateBooking = tool({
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
```

Dans cet exemple, vous définissez `updateBooking`. Le SDK ajoute `updateBooking.restore()` pour lire une offre ou un reçu enregistré. L’identifiant d’outil `booking.update` reste fixe. Conservez les noms enregistrés à la réouverture des fils. Chaque offre du fil reçoit son propre `actionId` et porte la `revision` approuvée.

Ce gestionnaire exige une révision approuvée. Un gestionnaire autorisant l’exécution immédiate doit gérer l’absence des deux champs.

À la validation, `context.change` doit vérifier l’accès, le nombre de convives et la révision approuvée et enregistrer au plus une fois par identifiant d’action, le tout de façon atomique.

## Stockage des fils

| Méthode | Valeur de retour | Responsabilité |
| --- | --- | --- |
| `withLock(id, work)` | Promesse du résultat du traitement | Sérialiser le traitement de ce fil entre les workers. |
| `load(id)` | Promesse d’une chaîne ou de `undefined` | Lire l’instantané enregistré ou signaler un nouveau fil. |
| `save(id, data)` | `Promise<void>` | Valider la chaîne de l’instantané avant le retour. |

Utilisez un stockage persistant pour l’approbation. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation. Ces méthodes enregistrent les instantanés en texte JSON.

```ts
import type { ThreadStorage } from '@agent-inside/core'
import { db } from './database'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Validez la réservation d’écriture avant d’exécuter l’action. Une transaction couvrant toute la durée du verrou retarderait cette validation.

Définissez `version` pour identifier le contrat enregistré. Modifiez cette valeur lorsque les opérations enregistrées changent de sens.

## Appeler une action comme fonction

Renvoyez la décision à la même fonction avec un contexte authentifié à jour et un stockage limité au même client.

```ts
import { updateBooking } from './booking'

let result = await updateBooking({ guests: 4 }, { context, storage })
```

Votre application prend le relais. Le module local `booking-ui` affiche l’offre et attend le client. Renvoyez `true` pour **Approuver**, `false` pour **Refuser** ou `undefined` si le client ferme la boîte de dialogue. Conservez les [identifiants du fil et de l’action](../guides/recovery.md) dans la session autorisée. Cet exemple reste dans une seule session. Entre requêtes, recréez `context` et `storage` pour chaque décision.

```ts
import { confirmBookingChange } from './booking-ui'

while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await updateBooking({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Si le prix change, présentez les nouvelles conditions et demandez une nouvelle décision. La fonction utilise par défaut son identifiant d’outil comme version du contrat. Si vous définissez `version`, passez la même valeur pour la vérification, la décision et `updateBooking.restore`.

## Demander une approbation depuis un formulaire

Utilisez l’[action de réservation](#define-an-action) avec le nombre de convives de votre formulaire (`guests`). Lors de la **vérification**, ne passez que les champs métier modifiés. Construisez les options de décision dans l’hôte authentifié après un choix explicite. Ne transmettez jamais comme options le corps d’une requête ou la sortie d’un modèle. L’identifiant d’action désigne une offre sans conférer de droit.

```ts
let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Conservez l’identifiant du fil et l’identifiant d’action affiché dans la session autorisée. Utilisez la [fonction ci-dessus](#call-an-action-as-a-function) pour les décisions. Le gestionnaire de chat intégré accepte les requêtes de chat. Un formulaire peut utiliser sa propre route sans modèle.

### Définir le délai d’approbation

Les offres expirent par défaut après **15 minutes**. Pour un délai de cinq minutes, passez `approvalTimeoutMs: 5 * 60 * 1000`
avec `context` dans `updateBooking`, `agent.run` ou les options `handle` de l’hôte. Utilisez un nombre entier positif de millisecondes.
Fixez le délai lors de la proposition. La décision ne peut pas le modifier.
Le délai commence à l’émission de l’offre. La restauration conserve l’échéance. Si les conditions changent, la nouvelle offre bénéficie
du même délai et requiert une nouvelle décision. L’exécution suivante reprend le délai par défaut sauf nouvelle configuration.

### Modifier une offre

Lorsque le client modifie le nombre de convives, lisez `editedGuests` dans le formulaire. Refusez l’identifiant d’action affiché avant de proposer le nouveau nombre. Un message dans le chat laisse l’offre en attente. Utilisez un contexte à jour à chaque opération. Le SDK capture les arguments modifiés au début du traitement.

```ts
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Si le refus échoue ou reste incertain, arrêtez-vous et restaurez le fil initial. Après une nouvelle proposition, remplacez l’identifiant de fil enregistré dans la session autorisée et affichez la nouvelle offre. [Envoyez la nouvelle décision à la même fonction](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Demander une approbation dans le chat

Pour « Combien pour quatre ? », enregistrez une [consultation de prix](../../test/booking.ts) en plus de l’action. Le modèle peut demander le prix sans créer d’offre. Seule la personne qui décide voit l’aperçu d’approbation.

Utilisez votre modèle configuré et le contexte de réservation autorisé.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const initial = await agent.run('Change my booking to four.', { context, storage })
```

## Demander une approbation via MCP

[Recueillez la décision dans l’hôte authentifié](mcp.md#approve-a-change-in-the-host). Réutilisez les outils, le stockage et la version du contrat. Enregistrez les identifiants du fil et de l’action avant d’interroger le client pour que l’application puisse récupérer une offre modifiée ou une réponse perdue.

## Confirmer ou refuser

Poursuivez l’[exemple de chat](#request-approval-from-chat) avec son premier résultat, `initial`. Votre interface fournit `confirmBookingChange`. Elle conserve l’identifiant du fil et l’`actionId` affiché pour la [récupération](../guides/recovery.md), affiche la cible, les modifications, les avertissements et l’échéance puis attend un oui ou un non explicite. Renvoyez `true` pour approuver ou `false` pour refuser. Toute autre valeur, y compris `undefined` si le client ferme la boîte de dialogue, laisse l’offre en attente.

Cet exemple s’exécute dans une seule session authentifiée. Entre requêtes, recréez le contexte du client et le stockage délimité pour chaque décision.

```ts
import { confirmBookingChange } from './booking-ui'

let result = initial
while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await agent.run({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Si le prix change, l’aperçu suivant reçoit un nouvel identifiant d’action. Ne réutilisez jamais la décision précédente. Seul `result.status === 'executed'` confirme l’enregistrement d’une modification.

## Récupérer une écriture au résultat incertain

Après une déconnexion, revérifiez le client et la réservation et utilisez un contexte à jour. Utilisez `updateBooking.restore` pour un formulaire ou `agent.restore` pour le chat. Restaurez le fil enregistré avant d’envisager une nouvelle tentative.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Si un aperçu reste en attente, reprenez la même boucle de décision avec le résultat restauré. Pour `outcome_unknown`, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification.

## Séparer la notification d’opération du chat

Si `result.status` vaut `executed`, affichez une confirmation dans l’interface et rechargez la réservation depuis votre service. Si l’actualisation échoue, répétez uniquement la lecture.

## Préparer une modification dans un formulaire existant

Ici, `form` désigne le formulaire de réservation de l’application. L’utilisateur peut modifier une valeur suggérée avant de demander un aperçu. Un modèle sans outils remplit le formulaire. Le formulaire appelle directement la fonction avec les valeurs modifiées.

Ne réutilisez le schéma d’entrée que si la validation conserve les valeurs modifiables. Sinon, utilisez un schéma de formulaire sans transformation et appliquez la transformation une seule fois lors de la proposition.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.ts) · [Stockage SQLite](../../test/worker.mjs) · [Approbation du formulaire](../../test/direct.mjs) · [Parcours applicatifs](../../test/app-journeys.mjs)
