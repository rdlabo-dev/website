---
title: "TypeScript · Démarrage rapide"
sourceRevision: 8766da47b79e2deb65986acfd7d67f1518c33e31e390700dd95ee0b4f965882e
---

Définissez un outil une fois, puis appelez-le directement, depuis un agent de chat ou via un serveur MCP. Les trois utilisent le même contrôle d’accès et les mêmes règles d’approbation.

## 1. Créer un outil

`tool()` transforme une opération de l’application en fonction appelable. Le SDK vérifie les arguments selon `inputSchema`, appelle `execute` et vérifie le résultat selon `outputSchema`.

Ici, un restaurant facture `$50` par convive. L’exemple fait passer une réservation en mémoire de deux à quatre personnes sans modèle ni clé d’API.

```sh
npm install @agent-inside/core zod
```

<!-- quickstart ts -->

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const booking = { guests: 2 }
const total = (guests: number) => guests * 50

const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.string(),
  execute({ guests }) {
    booking.guests = guests
    return '$' + total(guests)
  },
})

const result = await updateBooking({ guests: 4 })
console.log(result) // $200
```

L’appel à `updateBooking` modifie immédiatement la réservation et renvoie `$200`. Les deux étapes suivantes ajoutent un contrôle d’accès et la possibilité de vérifier le prix.

## 2. Contrôler l’accès avec `enabled`

Utilisez `enabled` pour déterminer qui peut exécuter un outil. À l’appel, votre application peut transmettre l’identifiant ou les droits de l’utilisateur connecté dans `context`. Le SDK appelle `enabled` avec ce contexte.

```diff
  const updateBooking = tool({
    id: 'booking.update',
+   enabled: (guest: { canChange: boolean }) => guest.canChange,
    description: 'Change the number of guests on my booking',
```

Renvoyez `true` pour autoriser l’appel ou `false` pour le refuser. Ici, l’application a déjà vérifié le droit du client et l’a enregistré dans `context.canChange`.

```diff
- const result = await updateBooking({ guests: 4 })
+ const result = await updateBooking({ guests: 4 }, { context })
```

Si `canChange` vaut `false`, l’appel direct lève `Error: Access denied` avant toute modification de la réservation.

## 3. Prévisualiser la modification

Un client autorisé à modifier une réservation peut vouloir vérifier le prix. Ajoutez `preview` pour attendre son approbation avant la modification.

```diff
    enabled: (guest: { canChange: boolean }) => guest.canChange,
+   preview: ({ guests }) => ({
+     revision: String(booking.guests),
+     summary: 'Change my booking?',
+     changes: { guests, total: total(guests) },
+   }),
    description: 'Change the number of guests on my booking',
```

Renvoyez un bref `summary` et les `changes` proposés pour examen par le client. Le SDK détecte les modifications de la réservation avec la `revision` privée. Ici, seul le nombre de convives peut changer. Chaque exemple ci-dessous part de la réservation initiale pour deux.

| | Actuel | Proposé |
| --- | ---: | ---: |
| Convives | 2 | 4 |
| Total | $100 | $200 |

Pour une réservation réelle, incluez dans la révision toutes les conditions qui influent sur l’offre. [Revérifiez-la à l’enregistrement](approval.md#define-an-action) et écrivez au plus une fois par identifiant d’action.

## 4. Appeler l’outil directement

Un formulaire peut passer directement le nombre de convives à `updateBooking`. Avec `preview` activé, le SDK utilise un [`storage` limité à ce client](approval.md#thread-storage) pour conserver l’offre jusqu’à la décision du client.

```ts
const result = await updateBooking({ guests: 4 }, { context, storage })
```

Si `result.status` vaut `pending`, la réservation reste pour deux. Affichez `result.summary`, `result.changes`, les avertissements éventuels et l’échéance. Si le client choisit Approuver, renvoyez l’`actionId` de l’offre affichée à la même fonction.

```ts
if (result.status === 'pending') {
  const next = await updateBooking({
    actionId: result.actionId, action: 'approve', context, storage,
  })
}
```

Utilisez `reject` si le client refuse. Si `next.status` vaut à nouveau `pending`, affichez la nouvelle offre et attendez une nouvelle décision avec son nouvel `actionId`. Seul `executed` confirme la modification.

## 5. Utiliser l’outil dans le chat

Enregistrez `updateBooking` dans `tools` pour que le [modèle de chat](agent.md) puisse proposer un nombre de convives à partir d’un message. Votre application fournit toujours `context` et `storage`. Gardez la même `version` pour rouvrir les offres enregistrées.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const result = await agent.run('Change my booking to four.', { context, storage })
```

[Essayez dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval). Choisissez Approuver pour l’offre à `$200`. La démo porte le prix à `$220` juste avant que le SDK revérifie l’offre.

L’outil et ses arguments restent identiques. Le nouveau prix exige une approbation car le client a accepté `$200`. Le compteur d’écritures reste à 0 jusqu’à ce que le client choisisse Approuver $220.

## 6. Exposer l’outil via MCP

Enregistrez le même outil sur un [serveur MCP](mcp.md#approve-a-change-in-the-host) pour qu’un client MCP puisse demander une modification de réservation. Le client MCP fournit le nombre de convives. Votre application garde le contrôle de l’approbation.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant', version: 'booking-v1',
  tools: { updateBooking },
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

Passez le `context` de l’appelant à `server.handle`. Dans votre application, `storageFor` sélectionne son stockage et `confirmBookingChange` demande au client d’approuver ou de refuser.

[Options des outils](tools.md) · [Approbation et stockage](approval.md) · [Environnements d’exécution pris en charge](../README.md#runtime-support)
