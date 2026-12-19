---
title: TypeScript
sourceRevision: 6f886fa06ab1433bba1f71b09c161220d8316bb978338d7e4bc3106db301e8e0
---

Demandez une table pour quatre, puis changez le nombre de personnes sans répéter la question.

[Essayez le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) en choisissant **TypeScript** et **Modèle simulé**. Sélectionnez **5 personnes** pour voir qu’il ne reste que le créneau de 20 h. Aucune installation ni clé API n’est nécessaire.

## Rechercher une table

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

Vous pouvez réutiliser votre [connexion](providers/README.md). Avec [AI SDK](providers/README.md#ai-sdk), utilisez `const model = aiSdk(languageModel)` sans modifier `createAgent` ni les outils.

Pour tester toute la conversation dans un seul fichier, utilisez Node.js 22.19+ et enregistrez le code suivant sous `first.mjs`. Définissez `OPENROUTER_API_KEY` et `OPENROUTER_MODEL` sur le serveur. Choisissez un modèle Chat Completions acceptant la sélection forcée de fonction et `parallel_tool_calls`. Exécutez `node first.mjs`. **Ces requêtes sont payantes**, appels d’évaluation compris.

```js
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';
import { z } from 'zod';

const key = process.env.OPENROUTER_API_KEY;
const id = process.env.OPENROUTER_MODEL;
if (!key || !id) throw new Error('Set OPENROUTER_API_KEY and OPENROUTER_MODEL');
const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: key,
  model: id,
});

const venue = {
  findTables(guests = 2) {
    if (guests > 6) return [];
    return guests <= 4 ? ['7 pm', '8 pm'] : ['8 pm'];
  },
};

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    enabled: true,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => venue.findTables(guests),
  }),
};

const chat = createAgent({ model, tools }).startThread();
for (const question of ['A table for four tonight?', 'For six?']) {
  const turn = await chat.run(question);
  if (turn.finishReason !== 'completed') throw new Error(turn.finishReason);
  console.log(turn.text); // “7 or 8 pm” then “Only 8 pm”
}
```

Comptez 19 h ou 20 h pour quatre, puis seulement 20 h pour six. La formulation peut varier. Remplacez `guests <= 4` par `guests <= 6` pour obtenir les mêmes choix.

Demandez ensuite « Pour six demain ? ». Vérifiez que la réponse précise que seules les disponibilités de ce soir sont connues, sans rien affirmer pour demain. [Vérification](../architecture.md#the-turn-loop)

## Intégration dans votre application

Remplacez l’établissement d’exemple par [une recherche limitée aux droits de l’appelant](http.md#pass-private-context-to-a-read). Gardez [la conversation de chaque client](conversations.md) privée. Pour permettre à un assistant externe de vérifier les mêmes horaires, vous pouvez [exposer la recherche via MCP](mcp.md).

Une recherche ne bloque jamais de table. Pour modifier une réservation, il faut [demander une approbation](confirmation.md).
