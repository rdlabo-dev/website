---
title: Getting Started
---

## Try chat and MCP offline

Which song did I save last? Run the music example with Node.js 22.19 or later and npm. It uses a scripted model and a local MCP client, so you need no API key.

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

Both paths call `lastSaved`. The session selects the library. The tool accepts no user ID. Change Mia’s song in `examples/typescript/music.mjs` and run it again. Only Mia’s answers should change.

## Connect a live model

In your own Node.js server project, install Core and Zod for input validation.

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` on the server. Choose a model that supports forced function selection and `parallel_tool_calls`. Save the code as `first.mjs` and run `node first.mjs`. **Requests incur charges.**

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

The first answer is 12 bottles. The thread remembers that count, so the second answer is 6. The tool only reads data, so the actual stock stays at 12. Give each user a separate thread.

## Further reading

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [Approvals](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
