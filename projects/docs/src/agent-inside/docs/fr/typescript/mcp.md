---
title: "Serveur MCP · TypeScript"
sourceRevision: b3bdce93d60e4f4d3948469318507466cef02033f326d8d561681f699a8636d3
---

Un client MCP peut découvrir et appeler [l’outil `tables`](README.md#read) sans passer par votre agent de chat. Il exécute sa propre boucle. Le serveur n’a besoin d’aucun modèle.

```sh
npm install @agent-inside/mcp@0.3.0
```

## createMcpServer

Passez les outils à exposer. La recherche publique `tables` définit `enabled: true`. Si vous omettez `enabled`, l’enregistrement échoue.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

### async server.handle()

Dans une application Hono existante, dirigez la recherche publique vers le gestionnaire Fetch.

```ts
app.all('/mcp', c => server.handle(c.req.raw))
```

Pour les outils privés, passez `server.handle(c.req.raw, { context })` avec les droits de l’appelant authentifié. Voir [Autorisation MCP](../guides/authorization.md) pour la vérification des appelants.

### Ce que voit le client

Dans la liste des outils, le client voit `tables` avec un argument entier `guests`. Dans cet exemple, un appel avec `{"guests": 6}` renvoie un seul créneau, `20:00`. Un client qui négocie la version MCP 2026-07-28 reçoit `["20:00"]` sous forme de contenu structuré. Les anciens clients reçoivent `{"result":["20:00"]}`.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter le transport. L’hôte gère l’authentification, les limites de débit, la vérification des origines, les ressources et les prompts.

```ts
server.register(existingMcpServer, { context })
```

Utilisez un serveur SDK par portée autorisée. L’enregistrement sélectionne les outils visibles et chaque appel revérifie les droits. Recréez le serveur si la portée change. Choisissez des noms distincts de ceux des outils natifs de l’hôte.

## Approuver une modification dans l’hôte

Utilisez les mêmes [outils de réservation](drafts.md#define-an-action), le même stockage et la même version pour MCP et la reprise. L’interface de confirmation doit enregistrer l’identifiant du fil avant d’attendre la décision de l’utilisateur authentifié.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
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

Si l’offre est en attente, affichez-la de nouveau. Si le résultat est incertain, [vérifiez l’opération d’origine](../concepts/recovery.md#restore-the-operation).

[Référence TypeScript](../api/@agent-inside.mcp.md#createmcpserver) · [Tests d’enregistrement](../../test/mcp-read.mjs)
