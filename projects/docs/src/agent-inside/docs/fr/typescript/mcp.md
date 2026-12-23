---
title: "Serveur MCP · TypeScript"
sourceRevision: eed14e2f1d502af1f2f4a54ac0a26e534f5b72d57c4b698dd694aaa7bbd2f61f
---

Lancez un serveur local proposant une recherche publique. Le client MCP exécute sa propre boucle, vous n’avez donc besoin ni de modèle ni de clé d’API.

```sh
npm install @agent-inside/core @agent-inside/mcp zod @hono/node-server
```

## createMcpServer

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `name` | string | Oui | — | Nom du serveur. |
| `version` | string | Oui | — | Version du serveur. |
| `tools` | Table d’outils nommés | Oui | — | Définir `enabled` sur chaque outil. |
| `logger` | [Enregistreur](../guides/context.md#observing-calls) | Non | Aucune | Consigner les appels et les tours. |
| `storage` | Fonction | Actions | Aucune | Associer le contexte actuel au [stockage des fils](approval.md#thread-storage). |
| `preview` | Booléen | Non | `true` | Règle d’approbation de l’hôte. |
| `approve` | Fonction | Actions avec aperçu | Aucune | Recevoir une offre en attente avec `threadId` et `context`. Renvoyer une promesse de booléen. Omettre pour les écritures immédiates. |

Fournissez `context` si les outils l’exigent.

| Méthode | Argument obligatoire | Valeur de retour |
| --- | --- | --- |
| `handle(request, { context })` | Fetch `request` | `Promise<Response>` |
| `register(server, { context })` | `server` MCP existant | `McpServer` enregistré |

Enregistrez ce code dans `server.mts`. MCP exige un réglage explicite de `enabled`.

```ts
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
node server.mts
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

Pour les outils privés, passez `{ context }` comme second argument et utilisez un enregistrement par périmètre autorisé. L’enregistrement sélectionne les outils visibles et chaque appel revérifie l’accès. Recréez l’enregistrement si le périmètre change. Choisissez des noms distincts des outils natifs de l’hôte. Pour les actions, la fabrique de stockage reçoit ce même contexte de confiance.

## Approuver une modification dans l’hôte

Importez l’[action définie](approval.md#define-an-action) et les adaptateurs de votre projet. La fabrique de stockage limite chaque requête au client authentifié et à sa réservation. Avant d’interroger le client, l’interface de confirmation conserve l’identifiant d’outil, la version, l’identifiant du fil et l’identifiant d’action affiché. Elle ne renvoie un booléen qu’après une décision explicite.

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { updateBooking } from './booking'
import { storageFor } from './database'
import { confirmBookingChange } from './mcp-ui'

const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools: { updateBooking }, version,
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

Pour chaque requête, passez le service de réservation du client comme `context` à `server.handle`.

Si toutes les modifications exposées par un serveur peuvent s’exécuter immédiatement, définissez `preview: false` à l’enregistrement et omettez `approve`. Conservez la fabrique de stockage délimitée pour suivre les écritures. Les clients ne peuvent pas définir cette option par les arguments de l’outil.

Si les conditions changent pendant l’approbation, MCP demande à l’utilisateur de revoir les nouvelles conditions dans l’application.
La décision initiale ne peut autoriser la nouvelle offre. Le SDK n’appelle le rappel d’approbation qu’une fois par requête.
Rouvrez le fil enregistré comme ci-dessous, affichez la dernière offre et [demandez une nouvelle décision](approval.md)
avec son nouvel identifiant d’action. Ne répétez pas `tools/call`.

### Récupérer une réponse perdue

Utilisez l’action et la fabrique de stockage [importées ci-dessus](#approve-a-change-in-the-host). Limitez le stockage du serveur MCP au propriétaire authentifié et à la ressource. Gardez ce périmètre pour la récupération. Après une déconnexion, ne répétez pas `tools/call`. Rouvrez le fil enregistré avec la même configuration et le contexte actualisé du propriétaire.

```ts
const access = { context, storage: storageFor(context), version }
const result = await updateBooking.restore(threadId, access)
```

Si l’offre est en attente, réaffichez-la. Après approbation explicite, utilisez `await updateBooking({ actionId: result.actionId, action: 'approve', ...access })`. En cas de doute sur le résultat, [vérifiez l’opération initiale](../guides/recovery.md#restore-the-operation).

[Référence TypeScript](../reference/@agent-inside.mcp.md#createmcpserver) · [Tests d’enregistrement](../../test/mcp-read.mjs)
