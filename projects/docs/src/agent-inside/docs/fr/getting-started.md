---
sourceRevision: 5cd580b8eee7b199cad134a2ed11bad21e8da8791adf6cc7004024616eafa0fa
title: Premiers pas
---

## Tester le chat et MCP hors ligne

Quel est le dernier morceau que j’ai enregistré ? Lancez cet exemple avec Node.js 22.19 ou une version ultérieure et npm. Le modèle suit un scénario et le client MCP fonctionne en local. Aucune clé API n’est requise.

```sh
git clone --branch v0.2.0 https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
npm ci
node examples/typescript/music.mjs
```

```text
Mia | Chat: Midnight Train | MCP: Midnight Train
Leo | Chat: Paper Planes | MCP: Paper Planes
```

Les deux appels passent par `lastSaved`. La session détermine la bibliothèque. L’outil ne prend aucun identifiant utilisateur. Modifiez le morceau de Mia dans `examples/typescript/music.mjs` et relancez le script. Seules les réponses de Mia changent.

## Connecter un modèle en ligne

Dans votre projet serveur Node.js, installez Core et Zod pour valider les entrées.

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

Définissez `OPENROUTER_API_KEY` et `OPENROUTER_MODEL` sur le serveur. Choisissez un modèle qui permet d’imposer une fonction et prend en charge `parallel_tool_calls`. Enregistrez le code dans `first.mjs` et lancez `node first.mjs`. **Les requêtes sont payantes.**

```js
import { createAgent, tool, ToolKind } from '@agent-inside/core';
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

const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  execute: ({ sku }) => ({ sku, count: sku === 'red' ? 12 : 0 }),
});

const agent = createAgent({ model, tools: { stock } });
const thread = agent.startThread();

const first = await thread.run('How many bottles of SKU red are in stock?');
if (first.finishReason !== 'completed') throw new Error(first.finishReason);
const next = await thread.run('If we use six of those, how many would remain?');
if (next.finishReason !== 'completed') throw new Error(next.finishReason);
console.log(first.text, next.text);
```

La première réponse indique 12 bouteilles. Le fil conserve ce nombre et la deuxième réponse indique qu’il en resterait 6. L’outil est en lecture seule, le stock reste donc de 12 bouteilles. Utilisez un fil par utilisateur.

## Pour aller plus loin

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [Approbations](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
