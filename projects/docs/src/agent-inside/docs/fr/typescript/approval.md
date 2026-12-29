---
title: "Approbation (TypeScript)"
sourceRevision: 12f7ba54aca4fa7197031e2bc9c63d6ceda4d50cfe86ee1843c034652a495f6e
---

Si l’utilisateur demande « Combien cela coûterait-il pour quatre ? », l’agent ne doit pas passer la réservation à quatre personnes.

Et s’il dit explicitement « Modifiez ma réservation pour quatre personnes » ?

Si le total double en passant de 100 à 200 $, il voudra peut-être connaître le nouveau prix avant de décider.

Agent Inside peut suspendre l’exécution avant l’appel d’un outil et demander l’approbation de l’utilisateur.

> Modifier la réservation B42 pour ce soir ?
> - Convives 2 → 4
> - Total 100 $ → 200 $
>
> Approuver ou refuser

Lorsque l’utilisateur approuve la proposition, Agent Inside revérifie le prix. S’il est passé de 200 à 220 $, le SDK renvoie une nouvelle proposition à approuver. La réservation reste pour deux jusqu’à acceptation du nouveau total.

Ce guide explique comment demander l’approbation d’un changement du nombre de convives et reprendre l’opération aux conditions approuvées.

[Tester une modification de prix et une seconde approbation sans clé d’API](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)

## Demander une approbation avant d’exécuter un outil

Ajoutez un rappel `preview` à l’outil pour demander une approbation avant de modifier la réservation.

L’outil sépare la préparation de la proposition de l’application de la modification approuvée.

| Étape | Rôle | Passer une réservation de deux à quatre personnes |
| --- | --- | --- |
| `preview` | Préparer une proposition pour l’utilisateur | Montrer la hausse du total de 100 à 200 $ en gardant la réservation pour deux |
| `execute` | Appliquer la modification approuvée | Vérifier que les conditions approuvées restent valables puis passer la réservation à quatre |

### Prévisualiser la modification

La réservation B42 est pour deux personnes à 50 $ chacune. L’application identifie la réservation et vérifie les droits de l’utilisateur. Transmettez les deux dans les champs `booking` et `permission` de `Context`.

```ts id=approval-booking
const booking = { id: 'B42', guests: 2, total: 100, price: 50 }

type Context = {
  booking: typeof booking
  permission: 'none' | 'readonly' | 'readwrite'
}
```

<!-- text=approval-quote -->
Définissez d’abord `quote()` pour calculer le nouveau total. La fonction renvoie un objet à trois propriétés.

<!-- text=approval-fields -->
| Propriété | Rôle |
| --- | --- |
| `summary` | Brève description de la proposition pour la boîte de confirmation |
| `changes` | Nombre de convives et prix avant et après la modification proposée |
| `revision` | Chaîne associant l’identifiant de réservation aux anciens et nouveaux effectifs et totaux. L’identifiant distingue les réservations de même effectif et même prix |

```ts id=approval-quote
function quote(booking: Context['booking'], guests: number) {
  const total = guests * booking.price
  return {
    revision: JSON.stringify([booking.id, booking.guests, booking.total, guests, total]),
    summary: `Change booking ${booking.id} for tonight?`,
    changes: {
      guests: { before: booking.guests, after: guests },
      total: { before: booking.total, after: total },
    },
  }
}
```

Vérifiez le devis pour quatre personnes.

```ts id=approval-inspect-quote
console.log(quote(booking, 4))
```

```json id=approval-quote-result
{
  "revision": "[\"B42\",2,100,4,200]",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

<!-- text=approval-dialog -->
La boîte de dialogue initiale tire sa question de la propriété `summary` et ses effectifs et totaux de `changes`.

### Appliquer la modification approuvée

Définissez `updateBooking` pour modifier le nombre de convives. Si vous fournissez un rappel `preview`, définissez aussi un `id` stable pour identifier l’outil.

```ts id=approval-update-booking
import { tool, type ToolContext, VersionConflictError } from '@agent-inside/core'
import { z } from 'zod'

export const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the guest count on a booking',
  enabled: (context: Context) => context.permission === 'readwrite',
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview: ({ guests }, { context }: ToolContext<Context>) => quote(context.booking, guests),
  execute({ guests }, { context, revision, actionId }) {
    if (!revision || !actionId || context.permission !== 'readwrite') {
      throw new Error('Approval and write access required')
    }
    const { booking } = context
    const current = quote(booking, guests)
    if (revision !== current.revision) {
      throw new VersionConflictError()
    }
    booking.guests = guests
    booking.total = current.changes.total.after
    return { status: 'completed' as const, text: `Guest count updated to ${guests}. The total is $${booking.total}.` }
  },
})
```

Si l’établissement ne peut pas accueillir quatre personnes, levez une erreur applicative dans `preview`. Un appel direct ou un appel à `agent.run()` propage l’erreur. HTTP et MCP masquent les détails de l’exception. Si la vérification initiale échoue, aucune proposition n’est enregistrée. Si elle échoue au moment de l’approbation, la réservation reste inchangée et la proposition initiale reste en attente.

À l’approbation, le SDK rappelle `preview` et compare `revision` à la valeur initiale. Le prix pouvant changer juste après ce contrôle, `execute` rappelle `quote()` juste avant l’enregistrement.

| Moment du contrôle | En cas de changement des conditions |
| --- | --- |
| Dans `preview` à l’approbation | Le SDK renvoie une nouvelle proposition à l’état `pending`. Redemandez l’approbation |
| Dans `execute` juste avant l’enregistrement | L’application arrête la mise à jour et signale `VersionConflictError`. Le SDK renvoie `not_executed` à l’appelant |

Vérifiez la disponibilité et le prix dans la même opération atomique que l’écriture, même avec `preview: false`. Ne signalez `VersionConflictError` que si vous avez la certitude que l’écriture n’a pas eu lieu. Un appel direct à exécution immédiate avec `preview: false` transmet l’exception à l’application. Si l’écriture a pu réussir, vérifiez l’opération initiale avant de réessayer.

## Tester un changement de prix

<!-- text=approval-test -->
Utilisez des assertions pour vérifier que la réservation reste intacte jusqu’à l’approbation du nouveau prix.

### Vérifier le droit d’écriture

Appelez `updateBooking` directement avec un compte en lecture seule.

```ts id=approval-test-permissions
import assert from 'node:assert/strict'
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const reader: Context = { booking, permission: 'readonly' }
await assert.rejects(updateBooking({ guests: 4 }, { context: reader, storage }), /Access denied/)
assert.equal(booking.guests, 2)
```

Avec le droit `readonly`, l’appel lève `Error: Access denied`. Il ne crée aucune proposition et laisse la réservation intacte.

### Redemander l’approbation si le prix change

Appelez maintenant `updateBooking` pour quatre avec un compte ayant le droit d’écriture. L’état `pending` signifie que l’outil attend la décision. La réservation est toujours pour deux.

```ts id=approval-propose
const context: Context = { booking, permission: 'readwrite' }
const initial = await updateBooking({ guests: 4 }, { context, storage })
assert.equal(initial.status, 'pending')
console.log(initial.changes) // Total $100 → $200

assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

Supposons que le prix par personne passe de 50 à 55 $ pendant l’examen de la proposition à 200 $. Simulez un clic sur Approuver en passant l’`actionId` de la proposition affichée.

```ts id=approval-reprice
booking.price = 55
const revised = await updateBooking({
  actionId: initial.actionId, action: 'approve', context, storage,
})
assert.equal(revised.status, 'pending')
assert.notEqual(revised.actionId, initial.actionId)
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
console.log(revised.changes) // Total $100 → $220
```

L’état est de nouveau `pending`. La nouvelle proposition a un autre identifiant et la réservation initiale reste intacte.

### Approuver ou refuser

Affichez le nouveau prix. Si l’utilisateur l’approuve, passez cette fois `revised.actionId`.

```ts id=approval-approve
const result = await updateBooking({
  actionId: revised.actionId, action: 'approve', context, storage,
})
assert.equal(result.status, 'executed')
assert.equal(booking.guests, 4)
assert.equal(booking.total, 220)
```

Pour tester le refus, remplacez la dernière approbation par le code suivant et relancez l’exemple depuis le début.

```ts id=approval-reject
const result = await updateBooking({
  actionId: revised.actionId, action: 'reject', context, storage,
})
assert.equal(result.status, 'rejected')
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

Comparez à chaque étape le total proposé au total réel de la réservation. Les deux dernières lignes montrent les deux issues possibles pour la proposition à 220 $.

| Action de l’utilisateur | État | Convives réservés | Total de la réservation | Total proposé |
| --- | --- | ---: | ---: | ---: |
| Avant toute modification | — | 2 | $100 | — |
| Demander à passer à quatre personnes | `pending` | 2 | $100 | $200 |
| Approuver la proposition à 200 $ après la hausse | `pending` | 2 | $100 | $220 |
| Approuver la proposition à 220 $ | `executed` | 4 | $220 | — |
| Refuser la proposition à 220 $ | `rejected` | 2 | $100 | — |

## Demander une approbation dans votre application

Réutilisez le même outil `updateBooking` appelé directement dans un [formulaire existant](#request-approval-in-a-form), un [chat IA](#request-approval-in-chat) ou un [serveur MCP](#request-approval-over-mcp).

L’outil calcule déjà le nouveau prix et vérifie les conditions approuvées. Chaque interface doit afficher la proposition et transmettre la décision à l’outil.

Testez chaque exemple séparément à partir de la [définition de `updateBooking`](#ask-for-approval-before-running-a-tool). Après le test de changement de prix, rétablissez la réservation pour deux personnes à 50 $ chacune, soit 100 $ au total.

### Créer une boîte de confirmation

Si l’état est `pending`, identifiez la réservation à l’écran et utilisez `summary` et `changes` pour afficher la boîte de dialogue de l’introduction. Affichez les `warnings` éventuels et convertissez `expiresAt` en date et heure pour indiquer l’échéance.

La boîte de dialogue et l’outil utilisent des valeurs distinctes pour identifier la proposition et vérifier ses conditions.

| Champ | Où la définir ou la trouver | Ce qu’elle identifie |
| --- | --- | --- |
| `id` | Définition de l’outil avec `tool()` | L’outil, ici `booking.update` |
| `toolId` | Résultat en attente | L’outil à l’origine de la proposition |
| `threadId` | Résultat | La suite d’opérations de la demande initiale à la fin du traitement |
| `actionId` | Résultat en attente | La proposition précise affichée à l’utilisateur |
| `revision` | Renvoyée par `preview` et passée à `execute` | La réservation et les conditions à approuver |

Une proposition de remplacement reçoit un nouvel `actionId` même dans le même fil. Le résultat en attente transmis à l’interface omet `revision`.

Vérifiez l’accès de l’utilisateur authentifié à la réservation à chaque lecture et écriture. Avant d’ouvrir la boîte de dialogue, conservez dans sa session les identifiants du fil et de la proposition affichée. Fermer sans décider laisse la proposition en attente.

Si le processus couvre plusieurs requêtes, utilisez un [stockage persistant](storage.md#choose-a-storage-format). Recréez `context` à chaque requête à partir des droits actuels de l’utilisateur authentifié et de la réservation visée.

### Demander une approbation dans un formulaire

Quand l’utilisateur choisit Vérifier les modifications, lisez le nombre de convives du formulaire dans `guests` et passez-le à `updateBooking`. Construisez les arguments d’approbation ou de refus sur le serveur. Ne transmettez jamais directement à `updateBooking` une sortie de modèle ou un corps de requête brut.

```ts id=approval-form-offer
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const guests = 4

let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) {
  throw new Error('Missing thread ID')
}
```

À l’envoi, récupérez la proposition `offer` enregistrée dans la session. Placez l’identifiant affiché dans `submittedActionId` et la décision de l’utilisateur dans le booléen `approved`. Si l’outil renvoie une autre proposition en attente, remplacez la proposition et son identifiant dans la session avant d’actualiser la boîte de dialogue.

```ts id=approval-form-decision
if (offer.status === 'pending') {
  if (submittedActionId !== offer.actionId || typeof approved !== 'boolean') {
    throw new Error('Review the current proposal')
  }
  const decision = await updateBooking({
    actionId: offer.actionId, action: approved ? 'approve' : 'reject', context, storage,
  })
  if (decision.status === 'pending') {
    offer = decision
  }
  console.log(decision.status)
}
```

### Demander une approbation dans le chat

Enregistrez `updateBooking` auprès de l’agent de chat. Si un outil fournit un rappel `preview`, `createAgent()` exige une `version`.

Ici, `booking-v1` identifie le contrat de l’outil. À l’approbation, le SDK vérifie que ce contrat correspond à celui de la création. La version du fil augmente à chaque enregistrement, tandis que `revision` reflète les conditions du devis.

```ts id=approval-chat-agent
import { createAgent, memoryStorage } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { updateBooking },
  version: 'booking-v1',
})
const chatResult = await agent.run('Change my booking to four guests.', { context, storage })
```

Pour [récupérer la première réponse en cas de perte](storage.md#recover-a-missing-first-reply), enregistrez un UUID avant d’envoyer la question et transmettez-le dans `newThreadId`. Restaurez le fil avec le même identifiant avant d’envoyer une nouvelle requête. Pour les écritures immédiates via un agent ou MCP, le SDK fournit un `actionId` sans `revision`. Utilisez cet identifiant pour rechercher le reçu si le résultat est incertain. Les appels directs à exécution immédiate nécessitent l’identifiant de requête propre à votre application. Un fil peut contenir plusieurs opérations.

Ne montrez la proposition qu’à la personne habilitée à décider. Pour répondre à « Combien cela coûterait-il pour quatre ? », enregistrez un outil distinct en lecture seule qui reprend la logique tarifaire de `updateBooking`.

Tant que l’état est `pending`, `decide()` appelle une fonction de l’application, `confirmBookingChange()`, pour ouvrir la boîte de dialogue. Faites-lui renvoyer `true` pour approuver, `false` pour refuser ou `undefined` si l’utilisateur ferme sans décider.

```ts id=approval-chat-decide
import type { Result } from '@agent-inside/core'

type Pending = Extract<Result, { status: 'pending' }>

async function decide(
  result: Result,
  confirmBookingChange: (offer: Pending) => Promise<boolean | undefined>,
) {
  while (result.status === 'pending') {
    const approved = await confirmBookingChange(result)
    if (typeof approved !== 'boolean') {
      break
    }
    result = await agent.run({
      actionId: result.actionId,
      action: approved ? 'approve' : 'reject',
      context,
      storage,
    })
  }
  return result
}
```

Passez le résultat de `agent.run()` et votre rappel `confirmBookingChange()` à `decide()`.

```ts id=approval-chat-result
const chatDecision = await decide(chatResult, confirmBookingChange)
if (chatDecision.status === 'executed') {
  console.log('Booking updated.')
}
```

Si l’outil renvoie encore `pending`, l’itération suivante affiche la nouvelle proposition. Fermer la boîte de dialogue quitte la boucle sans envoyer de décision.

Cet exemple attend la décision dans le même processus. Si elle arrive dans une requête distincte, passez à `agent.run()` un nouveau `context` avec les droits actuels de l’utilisateur.

### Demander une approbation via MCP

Un serveur MCP ne demande qu’une décision par appel d’outil. En cas de changement de prix, chaque interface traite la nouvelle proposition différemment.

| Interface | Si le prix change |
| --- | --- |
| Formulaire | Actualiser la boîte de dialogue avec la nouvelle proposition de `updateBooking` |
| Chat | `decide()` rouvre la boîte de dialogue avec la nouvelle proposition de `agent.run()` |
| MCP | Le client reçoit une erreur d’outil. L’hôte retrouve la nouvelle proposition dans le fil initial et l’affiche |

Pour enregistrer `updateBooking` sur un serveur MCP, fournissez deux fonctions de l’application.

- `storageFor` renvoie un stockage limité à l’utilisateur authentifié et à la réservation visée.
- `approve` affiche la proposition à cet utilisateur et renvoie `true` pour l’approbation ou `false` pour le refus. S’il ferme la boîte de dialogue, levez une exception pour interrompre la décision. Le client MCP reçoit une erreur d’outil et la proposition reste en attente.

```ts id=approval-mcp-server
import { createMcpServer } from '@agent-inside/mcp'
import type { Result, ThreadStorage } from '@agent-inside/core'

type BookingOffer = Extract<Result, { status: 'pending' }> & {
  threadId: string
  context: Context
}

const version = 'booking-v1'

function createBookingServer(
  storageFor: (context: Context) => ThreadStorage,
  approve: (offer: BookingOffer) => Promise<boolean>,
) {
  return createMcpServer({
    name: 'restaurant',
    version,
    tools: { updateBooking },
    storage: storageFor,
    approve,
  })
}
```

<!-- text=approval-server -->
Passez les deux fonctions à `createBookingServer()`. À chaque requête, vérifiez les droits de l’utilisateur et la réservation puis passez-les dans `context` à `server.handle()`.

L’hôte doit recueillir la décision dans une interface réservée à l’utilisateur autorisé. Les arguments d’outil ou les déclarations du client MCP seuls ne prouvent pas l’approbation. Avant d’ouvrir la boîte de dialogue, enregistrez pour l’utilisateur et la réservation l’identifiant de l’outil, la version du serveur et les identifiants du fil et de la proposition.

#### Redemander l’approbation si les conditions changent

Si une modification de prix déclenche une erreur d’outil, la nouvelle proposition figure déjà dans le fil initial. L’hôte doit appeler `updateBooking.restore()` pour la récupérer. Ne renvoyez pas `tools/call`.

Passez à la fonction ci-dessous l’identifiant du fil enregistré, un nouveau `context` après vérification de l’utilisateur et de la réservation, le sélecteur de stockage `storageFor` et un rappel `confirmOffer`. Faites afficher par `confirmOffer` la dernière proposition et renvoyer `true` pour approuver, `false` pour refuser ou `undefined` à la fermeture de la boîte de dialogue. Utilisez la `version` du serveur initial pour la restauration et la décision.

```ts id=approval-mcp-review
async function reviewBooking(
  threadId: string,
  context: Context,
  storageFor: (context: Context) => ThreadStorage,
  confirmOffer: (offer: BookingOffer) => Promise<boolean | undefined>,
) {
  const access = { context, storage: storageFor(context), version }
  const result = await updateBooking.restore(threadId, access)
  if (result?.status !== 'pending') {
    return result
  }

  const approved = await confirmOffer({ ...result, threadId, context })
  if (typeof approved !== 'boolean') {
    return result
  }
  return updateBooking({
    ...access,
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
  })
}
```

Demandez à `confirmOffer` d’enregistrer le nouvel identifiant de proposition avant affichage. Si l’utilisateur ferme la boîte de dialogue, quittez sans envoyer de décision. Si une décision donne encore `pending`, demandez à l’utilisateur de revoir les dernières conditions. Si le résultat reste incertain, [vérifiez l’opération initiale](#recover-when-no-response-arrives-after-approval).

## Gérer les propositions en attente

Revenez à l’[exemple de formulaire](#request-approval-in-a-form) juste après l’affichage de la proposition pour quatre.

### Permettre aux utilisateurs de modifier une proposition

Supposons que l’utilisateur choisisse trois personnes. Lisez le nouveau nombre dans `editedGuests`, refusez la proposition pour quatre puis créez une proposition pour trois.

```ts id=approval-edit
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') {
    throw new Error('Restore the original thread')
  }
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) {
    throw new Error('Missing thread ID')
  }
}
```

Dès que la nouvelle proposition est prête, remplacez les identifiants du fil et de la proposition dans la session puis affichez le total pour trois. Si le refus initial reste incertain, vérifiez le fil initial avant d’envoyer une autre requête.

### Restaurer une proposition en attente

Si l’utilisateur recharge la page avant de décider, passez l’identifiant du fil de la session à `updateBooking.restore()`. Vérifiez qu’il peut toujours modifier la réservation et utilisez le stockage associé.

```ts id=approval-restore
const pendingOffer = await updateBooking.restore(threadId, { context, storage })
if (pendingOffer?.status === 'pending') {
  console.log(pendingOffer.summary, pendingOffer.changes)
}
```

Si l’état est `pending`, rouvrez la boîte de dialogue avec l’identifiant de la proposition restaurée.

### Définir le délai d’approbation

Pour limiter la validité du devis à cinq minutes, définissez `approvalTimeoutMs` à la [création de la proposition](#request-approval-in-a-form).

```diff id=approval-timeout
- let offer = await updateBooking({ guests }, { context, storage })
+ let offer = await updateBooking({ guests }, { context, storage, approvalTimeoutMs: 5 * 60 * 1000 })
```

Le délai d’approbation par défaut est de 15 minutes.

## Enregistrer les modifications dans un service de réservation

Jusqu’ici, l’outil modifiait directement le nombre de convives et le total dans `booking`. Dans un service réel, un autre client peut réserver la dernière table ou un employé modifier le prix pendant l’examen de la proposition.

### Vérifier les droits et les conditions

Même après approbation de 220 $ pour quatre, il peut ne rester que deux places au moment de l’enregistrement. Revérifiez les disponibilités et le prix de `preview` juste avant la mise à jour de la base.

Incluez dans la `revision` renvoyée par `quote()` toute condition pouvant influencer l’approbation. Outre l’identifiant de réservation, les effectifs et prix, cela peut inclure les disponibilités et les frais. Dans `execute`, verrouillez les lignes de réservation, de disponibilité et de prix et vérifiez les droits d’écriture et les conditions actuelles dans la même transaction.

Si vous ne pouvez plus accueillir quatre personnes, laissez la réservation intacte et signalez `VersionConflictError`. L’application reçoit `not_executed` et prévient l’utilisateur que la réservation reste inchangée.

Pour une demande conditionnelle comme « Annulez seulement si je suis intégralement remboursé », vérifiez la condition à la préparation de la proposition puis juste avant l’enregistrement.

### Éviter les écritures en double

Même si l’utilisateur clique deux fois sur Approuver, une proposition ne doit modifier la réservation qu’une fois au plus. Le SDK [vérifie la version du fil](storage.md#prevent-conflicting-updates) pour qu’une seule requête puisse exécuter `execute`.

Le service de réservation doit lui aussi limiter chaque proposition à une mise à jour. Dans PostgreSQL, ajoutez par exemple une contrainte d’unicité sur la paire de colonnes `scope_id` (périmètre d’autorisation) et `action_id` (identifiant de proposition). Insérez la paire au début de la transaction de mise à jour.

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

La première insertion renvoie l’identifiant de proposition. Vous pouvez alors poursuivre la mise à jour. Si la paire existe déjà, aucune ligne n’est renvoyée. Vérifiez le résultat initial et terminez sans modifier à nouveau la réservation.

### Enregistrer un reçu

Le service de réservation consigne la proposition à l’origine de la modification, la réservation concernée et les changements effectués. Cet enregistrement du résultat constitue un reçu.

<!-- text=approval-receipt -->
Dans l’objet renvoyé par `execute`, affectez le message de confirmation à `text` et donnez à `status` la valeur `completed`. Incluez les deux propriétés dans le schéma de sortie. N’incluez aucune donnée privée dans la confirmation.

Pour les modifications suivies dans un fil, limitez `text` à 4 096 octets en UTF-8 (4 Kio). Si le texte est vide, ne contient que des espaces ou dépasse cette limite, le SDK remplace l’intégralité de la confirmation par « Action completed. » dans la réponse et dans le fil enregistré. L’écriture reste validée.

Dans cet exemple, consignez dans la ligne insérée le passage de deux à quatre personnes et le total final de 220 $. Validez ensemble la modification et le reçu. En cas d’échec, la transaction peut annuler les deux écritures, identifiant de proposition compris.

| Stockage | Contenu |
| --- | --- |
| Stockage du SDK via `ThreadStorage` | Historique, propositions en attente, état d’exécution de l’agent et résultats |
| Base de données du service de réservation | Nombre de convives et prix confirmés, plus un reçu par identifiant de proposition |

Le SDK [enregistre le fil](storage.md#save-even-when-there-are-no-new-messages) dans une transaction distincte de celle utilisée par le service pour la réservation et le reçu.

## Récupérer le résultat en l’absence de réponse après approbation

Supposons que la connexion tombe juste après un clic sur Approuver. Même sans confirmation visible, la réservation peut déjà avoir changé.

Dans un formulaire, vérifiez l’opération initiale avec l’identifiant du fil enregistré avant l’ouverture de la boîte de dialogue. Faites-le avant de renvoyer la moindre modification.

```ts id=approval-recover
const saved = await updateBooking.restore(threadId, { context, storage })
console.log(saved?.status)
```

Dans le chat, utilisez [`agent.restore()`](agent.md#retrieve-a-conversation). Pour MCP, [incluez la version initiale du serveur](#request-approval-again-when-the-terms-change) à l’appel de `updateBooking.restore()`.

| État restauré | Signification |
| --- | --- |
| `pending` | La dernière proposition attend la décision de l’utilisateur |
| `executed` | La modification de réservation est confirmée |
| `rejected` | L’utilisateur a refusé la proposition |
| `not_executed` | L’absence de modification de la réservation est confirmée |
| `outcome_unknown` | On ignore si la réservation a changé |

<!-- text=approval-expiry -->
Après expiration d’une proposition, `updateBooking.restore()` peut renvoyer `null`. Si l’issue reste incertaine, [vérifiez l’opération initiale](#check-an-operation-with-an-unknown-outcome).

### Afficher une modification confirmée

Vérifiez que l’identifiant de proposition restauré correspond à celui envoyé. Affichez l’effectif et le prix confirmés figurant sur le reçu du service. Si les dernières données de réservation sont inaccessibles, répétez uniquement la lecture.

### Vérifier une opération au résultat inconnu

Si le serveur s’arrête juste après la validation de la modification par le service de réservation, le SDK peut ne jamais enregistrer le résultat. Le fil ne retient alors que le début d’exécution et sa restauration renvoie `outcome_unknown`.

Comparez la valeur restaurée de `actionId` à l’identifiant de proposition enregistré avant l’ouverture de la boîte de dialogue. Utilisez cet identifiant pour rechercher le reçu dans le service de réservation. S’il n’y figure pas encore, l’opération est peut-être toujours en cours. Attendez de pouvoir [vérifier le résultat initial](../reference/errors.md#when-the-outcome-is-unknown) avant de renvoyer la modification.

## Résumé

<!-- text=approval-summary -->
Avec `preview` et `execute` définis sur `updateBooking`, les formulaires, le chat IA et MCP partagent les règles de tarification et vérifient les mêmes conditions approuvées.

Le [stockage](storage.md) conserve la proposition et l’état d’exécution. Même après fermeture de l’application, les utilisateurs peuvent revenir consulter les dernières conditions et décider avant l’expiration.

Dans le service de réservation, revérifiez les conditions approuvées juste avant l’enregistrement et n’autorisez qu’une modification par identifiant de proposition. En l’absence de réponse, recherchez d’abord le reçu avec cet identifiant pour décider de la suite.

- [Champs de l’aperçu et paramètres d’approbation](../reference/typescript-approval.md)
