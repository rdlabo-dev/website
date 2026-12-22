---
title: "Serveur MCP · TypeScript"
sourceRevision: 5ec25a7eb88813edd5d00c3db0ed2ff90c6844216eb37503e9bfb2fa37d776cc
---

Exposez les [outils activés](README.md#context-and-permissions) à un client MCP. Le client exécute sa propre boucle. Le serveur n’a besoin d’aucun modèle.

`npm install @agent-inside/mcp@0.3.0`

## createMcpServer

Pour un outil public `tables` de l’application, montez `server.handle` comme gestionnaire Fetch.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[Authentifiez les requêtes](../guides/authorization.md) et, pour les outils privés, fournissez un contexte à jour avec `server.handle(request, { context })`.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter un transport. L’hôte gère l’authentification, la limitation de débit, le contrôle des origines ainsi que les ressources et les prompts éventuels.

Appelez `server.register(existingMcpServer, { context })` sur l’adaptateur renvoyé par `createMcpServer`. Utilisez un serveur SDK par portée autorisée. Les outils visibles sont sélectionnés à l’enregistrement, puis les droits sont revérifiés à l’utilisation. Recréez le serveur si la portée change. Évitez tout conflit de noms avec les outils natifs.

Voir les [tests d’enregistrement](../../test/mcp-read.mjs).

## Approuver une modification dans l’hôte

Enregistrez l’identifiant du fil avant d’interroger l’utilisateur. Partagez les [outils de réservation](drafts.md#from-a-question-to-a-confirmed-change), le stockage et la version avec l’agent chargé de la reprise des modifications.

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

Après une déconnexion, ne rappelez pas l’outil. Pour la reprise, appelez `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` avec le même propriétaire autorisé.

[Approbation et reprise par l’hôte](../concepts/approval.md#mcp) · [Référence TypeScript](../api/@agent-inside.mcp.md#createmcpserver)
