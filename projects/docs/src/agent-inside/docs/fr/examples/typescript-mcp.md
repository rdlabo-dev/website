---
title: "Serveur et client MCP (TypeScript)"
sourceRevision: 9cd5444b3a44bd7cee95aa9d42ea764722ee65f1816d55f3f025e1aaffb5018c
---

## Démarrer un serveur local

Exposez la fonction `tables` du [démarrage rapide](../typescript/README.md#3-expose-the-tool-over-mcp) sur un serveur MCP local et appelez-la directement depuis un client. Aucun modèle ni clé d’API n’est nécessaire.

Si vous avez déjà créé `server` dans le démarrage rapide, passez à la [réception des requêtes locales](#accept-local-requests). Pour commencer dans un nouveau fichier, utilisez les paquets et le code ci-dessous.

```sh
npm install @agent-inside/core @agent-inside/mcp zod
```

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

### Accepter les requêtes locales

Installez `@hono/node-server` pour recevoir les requêtes HTTP dans Node.js.

```sh
npm install @hono/node-server
```

```ts
import { serve } from '@hono/node-server'

serve({ hostname: '127.0.0.1', port: 8000, fetch: request => server.handle(request) })
```

Enregistrez le fichier sous `server.ts`. Avec une version de Node.js capable d’exécuter TypeScript directement, lancez `node server.ts`. Le serveur écoute localement sur le port 8000.

## Appeler l’outil

Connectez-vous à `http://127.0.0.1:8000/mcp` avec un client MCP compatible Streamable HTTP. Vérifiez que `tools/list` contient `tables`, puis essayez ces entrées avec `tools/call`.

| Arguments | Horaires disponibles |
| --- | --- |
| `{"guests": 4}` | `["19:00", "20:00"]` |
| `{"guests": 6}` | `["20:00"]` |
| `{"guests": 7}` | `[]` |

Le tableau montre les horaires disponibles sous forme de tableau de valeurs. Si le client affiche une réponse comme `{ "result": [...] }`, examinez le champ `result`.

Pour les données privées, [vérifiez l’accès](../typescript/tools.md#3-control-access-with-enabled) à chaque requête.

## Ajouter des outils à un serveur existant

Si vous exploitez déjà un serveur MCP, appelez `server.register()` avec votre instance `McpServer` existante, ici `existingMcpServer`, avant d’ouvrir la connexion. L’hôte gère l’authentification, les limites de débit, la vérification de l’origine, les ressources et les prompts.

```ts
server.register(existingMcpServer)
```

Enregistrez les outils séparément par périmètre d’autorisation. L’enregistrement détermine les outils visibles, chaque appel revérifie les droits. Réenregistrez les outils si le périmètre change. Évitez les noms des outils intégrés à l’hôte. La fabrique de stockage des actions reçoit le même contexte de confiance.

## Authentifier les requêtes

Sur un serveur privé, [configurez OAuth pour vérifier l’appelant](../typescript/authorization.md#protect-the-mcp-server-with-oauth) et confiez au service de réservation la vérification du titulaire.

## Approuver les modifications dans l’hôte

Pour [un outil exigeant une approbation](../typescript/approval.md#request-approval-over-mcp), l’hôte enregistre ces valeurs pour l’utilisateur et la réservation avant d’ouvrir l’écran de confirmation.

| Valeur à conserver | Utilisation en l’absence de réponse |
| --- | --- |
| `toolId` et `version` du serveur | Restaurer l’opération avec le contrat d’origine de l’outil |
| `threadId` | Retrouver l’opération initiale dans le stockage limité à l’utilisateur et à la réservation |
| `actionId` | Associer le résultat d’exécution à la proposition affichée |

### Récupérer une réponse perdue

Renvoyer `tools/call` pourrait créer une autre proposition pour la même réservation. Revérifiez l’identité et l’accès à la réservation puis restaurez l’opération initiale avec l’identifiant du fil enregistré.

- Si l’approbation est en attente, [ouvrez la dernière proposition et demandez une décision](../typescript/approval.md#request-approval-again-when-the-terms-change).
- Si l’opération a été exécutée, vérifiez l’identifiant de la proposition et affichez le reçu correspondant.
- Si le résultat est inconnu ou les identifiants diffèrent, attendez avant de réessayer et interrogez le service de réservation avec l’identifiant de la proposition initiale.

[Propriétés du serveur MCP et règles d’accès](../reference/typescript-mcp.md)
