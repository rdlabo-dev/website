---
title: "Premiers pas avec TypeScript"
sourceRevision: 82e9d7eff84a7d95eed5853b49358d66f63c56bfe96dbc89b355ccdd56caa86c
---

Calculez le prix d’un dîner pour quatre, puis réutilisez `total` dans le chat ou via MCP.

## Encapsuler votre fonction

Avec Node.js 24, installez le paquet principal et Zod pour cet exemple. Enregistrez le code dans `lookup.mjs` et exécutez `node lookup.mjs`.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const price = guests => guests * 5000
const total = tool({
  description: 'Dinner price in yen',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.int(),
  execute: ({ guests }) => price(guests),
})
console.log(await total({ guests: 4 }))
```

Le programme affiche **20000**. L’application peut appeler cet [outil de lecture](../concepts/tools.md) sans modèle.

## Poser une question dans le chat

[Essayez le chat dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) avec le modèle simulé. Aucune clé API n’est requise.

Pour utiliser un modèle payant avec cette recherche, définissez `OPENAI_API_KEY` sur le serveur et ajoutez cet exemple à la fin du fichier de recherche.

`npm install @ai-sdk/openai@4`

```js
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { total } })
const reply = await agent.run('What would dinner for four cost in yen?')
if (reply.finishReason !== 'completed') throw new Error(reply.finishReason)
console.log(reply.text)
```

Exécutez à nouveau le fichier. La réponse devrait indiquer 20 000 ¥. Le modèle choisit la formulation. Pour poursuivre la conversation, commencez par `const thread = agent.thread()` et utilisez `await thread.run(question)` à chaque tour. Voir le [fonctionnement de la boucle de l’agent](../concepts/agent-loop.md). [Utilisez un stockage partagé](../concepts/agent-loop.md#choose-a-conversation-lifetime) pour rouvrir un fil d’une requête à l’autre.

## Exposer la même recherche via MCP

Repartez de la [recherche initiale](#wrap-your-own-function) et omettez le bloc de chat pour que le chargement du serveur ne déclenche aucun appel payant. Pour ce tarif public, ajoutez `enabled: true` dans `tool({ ... })`. Pour les outils privés, vérifiez les droits de l’appelant authentifié. Ajoutez la configuration du serveur à la fin du fichier de recherche.

`npm install @agent-inside/mcp@0.3.0`

```js
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'dinner', version: '1', tools: { total } })
```

Montez `server.handle` comme gestionnaire Fetch. [Authentifiez les requêtes](mcp.md) avant de rendre le point de terminaison accessible. Un client MCP peut appeler `total` avec `{"guests": 4}` pour obtenir 20 000 ¥.

## Approuver une modification et la récupérer

Commencez par les [outils de réservation](../../test/booking.ts). [Prévisualisez la modification, demandez l’approbation et récupérez une réponse perdue](drafts.md#from-a-question-to-a-confirmed-change). Vérifiez l’écriture avec le reçu du service.

## Utiliser votre serveur existant

Dans une application Hono sur Workers, montez l’agent dans la route authentifiée. Pour l’agent de chat ci-dessus, utilisez `app.post('/chat', c => agent.handle(c.req.raw))`. La condition `workerd` du paquet sélectionne un import statique de Wasm. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

Envoyez du JSON par POST. Demandez `text/event-stream` pour recevoir les événements de progression. Le gestionnaire tient compte des pondérations de `Accept`, choisit JSON par défaut et renvoie 406 avant d’exécuter l’agent si aucun format n’est accepté.

## Réutiliser un schéma TypeScript

Les outils appelés directement acceptent les validateurs [Standard Schema V1](https://standardschema.dev/), même asynchrones. Pour les outils du modèle, les réponses structurées et MCP, utilisez un schéma qui implémente aussi Standard JSON Schema V1. Voir l’[exemple ArkType](../../test/standard.mjs). Le gestionnaire HTTP exige Zod 4.5.4 ou une version ultérieure de la série 4.x.

Définissez les arguments des outils comme des objets. Les objets Zod conservent le contrôle strict des clés. Avec les autres validateurs, configurez le schéma pour refuser au besoin les champs non déclarés. Les entrées des appels au modèle utilisent draft-07. Les résultats des outils et MCP utilisent draft-2020-12. Choisissez des transformations déterministes dont le schéma de sortie peut être représenté, afin de pouvoir revalider l’entrée initiale lors de l’approbation.

## Pour aller plus loin

- [Préparer, modifier et approuver une modification dans un formulaire existant](drafts.md)
- [Connexions aux modèles, fichiers et réponses typées](models.md)
- [Protéger MCP et approuver des modifications](mcp.md)
- [Parcourir les résultats par page et comprendre les limites de conversation](../../BUILD.md#paging-and-conversation-limits)
- [Proposer un chat via HTTP](../../BUILD.md#app-http-endpoint)
- [Différences avec le SDK précédent](migration.md)
