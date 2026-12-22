---
title: "TypeScript Aperçu et approbation"
sourceRevision: 5f65bee2682fae542463ae7d78dbb47d7f04f03934558499dd8792d2eda818c2
---

Utilisez un fil pour que le SDK attende l’approbation et revérifie l’offre. Le chat, MCP et les formulaires utilisant `agent.run(proposal)` prennent tous en charge ce processus.

Par défaut, un appel direct de l’action exécute immédiatement le gestionnaire. Avec [`preview: true`](#preview-and-save-on-one-endpoint), si l’empreinte correspond, le gestionnaire s’exécute sans nouveau devis. Votre application gère la confirmation et la récupération.

Pour utiliser [les identifiants d’action et les aperçus lors des appels directs](migration.md#changes-since-0.3.0), [compilez le SDK à partir des sources](../../CONTRIBUTING.md#build-and-check) avec `npm run setup`.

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

L’identifiant de l’outil `booking.update` reste fixe. Chaque offre du fil reçoit son propre `actionId` et contient la valeur approuvée de `revision`. Pour un enregistrement direct, chargez ces deux valeurs depuis le registre d’approbation de l’application pour ce client, cette réservation et cette entrée.

Lors de la validation, `change` doit vérifier les droits, le nombre de convives et la révision approuvée, puis enregistrer la modification au plus une fois par identifiant d’action, le tout de façon atomique. Lors de la récupération, `receipt` renvoie le reçu correspondant, `not_executed` si l’écriture ne pourra jamais être validée ou `unknown` si le résultat est incertain.

## Stockage des fils

Les actions des agents et de MCP nécessitent un stockage persistant des fils. Les [appels directs](#preview-and-save-on-one-endpoint) peuvent s’en passer. Ici, `db` est l’adaptateur de base de données de l’application, déjà limité au propriétaire authentifié et à la réservation concernée. Ces méthodes enregistrent les instantanés sous forme de texte JSON.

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

## Afficher un aperçu et enregistrer via le même point de terminaison

Cet exemple définit un outil distinct pour les appels directs.

Pour réserver une table pour une à quatre personnes, utilisez le même point de terminaison pour afficher le prix et enregistrer la modification. Activez le mode aperçu sur le serveur. N’acceptez du client que le nombre de convives et, éventuellement, l’empreinte. Votre application fournit la réservation authentifiée.

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

### Aperçu

Renvoyez un `summary` et une `revision` privée contenant chacun au moins un caractère autre qu’une espace, ainsi qu’un objet `changes` non vide, depuis `quote`. Le champ facultatif `warnings` est un tableau de chaînes. L’aperçu sérialisé ne doit pas dépasser 16 Kio.

Appelez `await submit(booking, 4)`. Affichez le résumé, les modifications et les avertissements de `preview`. Conservez la valeur de `hash` pour la confirmation. La révision reste privée.

Pour les aperçus en appel direct et les actions des agents et de MCP, renvoyez des valeurs simples compatibles avec JSON lors des transformations de schéma.

### Confirmation

Après validation de l’entrée, le SDK calcule `hash` en appliquant SHA-256 au tableau JSON `[toolId, normalizedInput]`. Utilisez le même SDK pour les deux requêtes.

| Décision du client | Appel côté serveur | Résultat |
| --- | --- | --- |
| Confirmer pour quatre | `await submit(booking, 4, hash)` | Exécuter `save` sans nouveau devis et renvoyer le résultat validé. |
| Passer à trois | `await submit(booking, 3, hash)` | Afficher le nouvel aperçu et redemander confirmation. |
| Annuler | Aucun appel | La réservation reste inchangée. |

Le mode aperçu transmet du JSON normalisé aux deux fonctions de rappel. Utilisez des clés de type chaîne et des tableaux explicites lorsque l’ordre importe. Distinguez la sortie en cas de réussite de `{preview, hash}`.

### Conflits de version

Si la révision a changé et qu’aucune écriture n’a eu lieu, renvoyez `{"status":"version_conflict"}`. L’appelant reçoit `{"status":"not_executed"}`. Obtenez un nouvel aperçu et redemandez confirmation.

Les appels directs ne fournissent ni révision ni identifiant d’action gérés par le SDK. Pour permettre la récupération à partir d’un stockage persistant, utilisez [l’approbation dans un fil](#define-an-action).

## Pour en savoir plus

[Garanties de stockage et de validation des transactions](../guides/approval.md#what-the-host-guarantees) · [Reprise](../guides/recovery.md)

[Tarification](../../test/booking.ts) · [Stockage SQLite](../../test/worker.mjs) · [Approbation du formulaire](../../test/direct.mjs) · [Parcours applicatifs](../../test/app-journeys.mjs)
