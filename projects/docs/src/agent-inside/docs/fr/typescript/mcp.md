---
title: "Serveur MCP · TypeScript"
sourceRevision: 43de725defdd666c35e16c0de35dc60d07917e53bfe6f035d147f1fc1fe923f7
---

Lancez un serveur local proposant une recherche publique. Le client MCP exécute sa propre boucle, vous n’avez donc besoin ni de modèle ni de clé d’API.

```sh
npm install @agent-inside/core@0.3.0 @agent-inside/mcp@0.3.0 zod@^4.5.4 @hono/node-server@2
```

## createMcpServer

Enregistrez ce code dans `server.mjs` (Node.js 24). MCP exige un réglage explicite de `enabled`.

```js
import { tool } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'
import { serve } from '@hono/node-server'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
serve({
  hostname: '127.0.0.1', port: 8000,
  fetch: request => new URL(request.url).pathname === '/mcp'
    ? server.handle(request) : new Response(null, { status: 404 }),
})
```

```sh
node server.mjs
```

### Ce que voit le client

Dans un autre terminal, appelez `tables` pour six personnes. Vous devriez obtenir uniquement `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Dans un client Streamable HTTP, connectez-vous à `http://127.0.0.1:8000/mcp` et listez les outils. Pour cet appel, MCP 2026-07-28 renvoie `["20:00"]` comme contenu structuré. Les anciens clients et la requête ci-dessus reçoivent `{"result":["20:00"]}`.

### async server.handle()

Dans une application Hono existante, remplacez `serve(...)` par `app.all('/mcp', c => server.handle(c.req.raw))`.

## Partager les droits entre appelants

Dans votre application TypeScript, réutilisez `tool`, `z` et `createMcpServer` ci-dessus. L’appel au chat utilise votre modèle configuré et peut entraîner des frais. Le client de l’exemple peut consulter la réservation de 19 h. Dans votre application, identifiez le client à partir de la [requête authentifiée](../guides/authorization.md) et revérifiez ses droits dans le service.

```ts
import { createAgent } from '@agent-inside/core'

type Guest = { canView: boolean; time: string }
const booking = tool({
  enabled: (guest: Guest) => guest.canView,
  description: 'Read my booking time',
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

const tools = { booking }
const guest = { canView: true, time: '19:00' }
const time = await booking({}, { context: guest })

const agent = createAgent({ model, tools })
const reply = await agent.run('When is my booking?', { context: guest })

const privateServer = createMcpServer({ name: 'venue', version: '1', tools })
function handle(request: Request, guest: Guest) {
  return privateServer.handle(request, { context: guest })
}
```

Transmettez le client actuel à `handle` à chaque requête MCP.

Si l’accès est refusé, l’appel direct échoue et l’outil est masqué dans le chat et dans MCP.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter le transport. L’hôte gère l’authentification, les limites de débit, la vérification des origines, les ressources et les prompts.

```ts
server.register(existingMcpServer)
```

Pour les outils privés, passez `{ context }` en deuxième argument et utilisez un serveur SDK par portée autorisée. L’enregistrement sélectionne les outils visibles et chaque appel revérifie les droits. Recréez le serveur si la portée change. Choisissez des noms distincts de ceux des outils natifs de l’hôte.

## Approuver une modification dans l’hôte

Utilisez les mêmes [outils de réservation](approval.md#define-an-action), le même stockage et la même version pour MCP et la reprise. L’interface de confirmation doit enregistrer l’identifiant du fil avant d’attendre la décision de l’utilisateur authentifié.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  // Les champs de l’aperçu et expiresAt restent aussi accessibles au premier niveau.
  async approve({ threadId, actionId, context, interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

### Récupérer une réponse perdue

Après une déconnexion, ne répétez pas `tools/call`. Rouvrez le fil enregistré avec la même configuration et le contexte à jour du propriétaire.

```ts
import { createAgent } from '@agent-inside/core'

const actions = createAgent({ tools, storage, version })
const result = await actions.thread({ id: threadId }).restore({ context })
```

Si l’offre est en attente, affichez-la de nouveau. Si le résultat est incertain, [vérifiez l’opération d’origine](../guides/recovery.md#restore-the-operation).

[Référence TypeScript](../reference/@agent-inside.mcp.md#createmcpserver) · [Tests d’enregistrement](../../test/mcp-read.mjs)
