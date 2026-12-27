---
title: "Chat depuis le navigateur"
sourceRevision: 9a830b999a996a3c5bb130cc9363a2637b7c1c6fbd434bccfd6f6fe745fa7fad
---

Utilisez une seule route POST authentifiée pour poser une question, la compléter, approuver ou refuser une proposition et récupérer une réponse perdue. Configurez le stockage des fils pour conserver la conversation entre requêtes.

- [TypeScript](../typescript/storage.md)
- [Python](../python/storage.md)

Authentifiez l’appelant, protégez la route contre les attaques CSRF et vérifiez l’accès à chaque fil avant de le charger. Construisez `context` sur le serveur.

## TypeScript

Utilisez l’identité vérifiée par le middleware Hono et un stockage limité à cet utilisateur. Configurez `agent` avec l’outil de disponibilité. Pour modifier les réservations, configurez le même agent avec [un outil exigeant une approbation et une version du contrat](../typescript/approval.md#request-approval-in-chat). Incluez la réservation et les droits de l’utilisateur dans le type `Context`.

```ts
app.post('/chat', c => {
  const context: Context = c.get('context')
  const storage = c.get('storage')
  return agent.handle(c.req.raw, { context, storage })
})
```

Sur Workers, la condition `workerd` du paquet sélectionne un import Wasm statique. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

## Python

Depuis une route HTTP ASGI authentifiée, passez la requête et le contexte de l’appelant à l’agent.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

## Envoyer une requête

Envoyez du JSON depuis le navigateur à la même route `/chat`. Si la requête HTTP réussit, `send()` renvoie le résultat tel quel. L’appelant choisit d’afficher une réponse ou de demander une décision. Ajoutez les en-têtes de protection CSRF de l’application.

```js
class ChatHttpError extends Error {
  constructor(status) {
    super('Chat request failed (' + status + ')')
    this.status = status
  }
}

async function send(body, signal) {
  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    throw new ChatHttpError(response.status)
  }
  return response.json()
}
```

## Poser une question

Par défaut, omettez l’identifiant du fil à la première question. Pour [récupérer la première réponse en cas de perte](../reference/http.md#requests), générez et enregistrez un UUID avant de l’envoyer dans `newThreadId`. À réception de la réponse, enregistrez `threadId` avec la conversation en cours.

```js
const first = await send({ question: 'Can you seat four tonight?' })
if (first.status === 'completed') {
  console.log(first.output) // Nous avons des tables à 19:00 et à 20:00.
}
```

### Poursuivre la conversation

Envoyez le même identifiant à chaque question de suivi. Omettez-le pour démarrer une nouvelle conversation.

```js
if (first.status === 'completed' && first.threadId) {
  const next = await send({ question: 'What about six?', threadId: first.threadId })
  if (next.status === 'completed') {
    console.log(next.output) // Nous avons une table à 20:00.
  }
}
```

## Approuver ou refuser une proposition

Une demande de modification de réservation renvoie une proposition d’état `pending`. Sur la page de réservation, ouvrez une boîte de dialogue du navigateur pour recueillir la décision. Si l’utilisateur la ferme ou saisit autre chose que « approve » ou « reject », le navigateur n’envoie rien.

```js
function askDecision(offer) {
  const text = [
    offer.summary,
    JSON.stringify(offer.changes, null, 2),
    ...(offer.warnings ?? []),
    'Expires at ' + new Date(offer.expiresAt).toLocaleString(),
    'Type "approve" or "reject".',
  ].join('\n')
  const answer = window.prompt(text)
  if (answer === 'approve') {
    return 'approve'
  }
  if (answer === 'reject') {
    return 'reject'
  }
}
```

Envoyez l’identifiant de la proposition affichée. Si le prix change et que la réponse vaut à nouveau `pending`, affichez la proposition actualisée et demandez une nouvelle décision.

```js
async function review(reply) {
  while (reply.status === 'pending') {
    const action = askDecision(reply)
    if (!action) {
      return reply
    }
    const { threadId, actionId } = reply
    try {
      reply = await send({ actionId, action })
    } catch (error) {
      if (error instanceof ChatHttpError && error.status < 500) {
        throw error
      }
      return checkDecision(threadId, actionId)
    }
    if (reply.status === 'outcome_unknown') {
      return checkDecision(threadId, actionId)
    }
  }
  return reply
}
```

## Récupérer une réponse perdue

Rouvrez la conversation après HTTP 409 et vérifiez les droits après HTTP 403. Dans les deux cas, ne renvoyez pas la décision. Si une déconnexion ou une erreur serveur laisse planer un doute, `checkDecision()` vérifie l’opération initiale avec l’identifiant du fil conservé avant l’envoi de la décision. Gardez les identifiants du fil et de la proposition dans la session pour permettre la récupération après fermeture de la page.

```js
async function checkDecision(threadId, actionId) {
  const saved = await send({ threadId, restore: true })
  if (saved?.status === 'pending') {
    return saved
  }
  const finalStates = ['executed', 'rejected', 'not_executed']
  if (saved?.actionId === actionId && finalStates.includes(saved.status)) {
    return saved
  }
  throw new Error('Check the original operation with the booking service.')
}
```

Si la proposition restaurée est en attente, affichez un bouton « Ouvrir la proposition ». Ne passez la proposition à `review()` qu’au clic sur ce bouton. Si le résultat reste inconnu ou concerne une autre proposition, recherchez le reçu dans le service de réservation avec l’identifiant de la proposition initiale. Ne renvoyez pas la décision.

Utilisez ces fonctions pour demander une modification de réservation.

```js
const offer = await send({ question: 'Change my booking to four guests.' })
const result = await review(offer)
if (result.status === 'executed') {
  console.log('Booking updated.', result.output)
} else if (result.status === 'rejected' || result.status === 'not_executed') {
  console.log('Booking unchanged.', result.output)
} else if (result.status === 'pending') {
  console.log('Waiting for approval.', result.summary)
} else if (result.status === 'completed') {
  console.log(result.output)
}
```

Seul `executed` confirme que la réservation a changé. Fermer la boîte de dialogue laisse la proposition à l’état `pending`.

## Ajouter un bouton d’annulation

Remplacez l’exemple de suivi par le code suivant. Créez un `AbortController` par question et passez son `signal` comme deuxième argument à `send()`.

```html
<button type="button" id="cancel">Cancel</button>
```

```js
const controller = new AbortController()
const cancel = document.querySelector('#cancel')
const abort = () => controller.abort()
cancel.addEventListener('click', abort)

try {
  if (first.status !== 'completed' || !first.threadId) {
    throw new Error('Check the first answer and thread ID.')
  }
  const followUp = await send({ question: 'What about six?', threadId: first.threadId }, controller.signal)
  if (followUp.status === 'completed') {
    console.log(followUp.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error.name !== 'AbortError') {
    throw error
  }
  console.log('Stopped waiting for the answer.')
} finally {
  cancel.removeEventListener('click', abort)
}
```

Une écriture déjà lancée sur le serveur se poursuit même si le navigateur cesse d’écouter. Si le résultat d’une modification de réservation ou d’une autre écriture reste incertain, [vérifiez l’opération initiale](../reference/errors.md#when-the-outcome-is-unknown) avant de réessayer.

[Requêtes, réponses, streaming et limites](../reference/http.md)
