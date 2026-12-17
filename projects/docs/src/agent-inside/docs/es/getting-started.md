---
sourceRevision: 5cd580b8eee7b199cad134a2ed11bad21e8da8791adf6cc7004024616eafa0fa
title: Primeros pasos
---

## Prueba el chat y MCP sin conexión

¿Cuál fue la última canción que guardé? Ejecuta el ejemplo con Node.js 22.19 o posterior y npm. El modelo sigue un guion y el cliente MCP se ejecuta en local. No necesitas una clave de API.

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

Ambas vías llaman a `lastSaved`. La sesión determina la biblioteca. La herramienta no acepta un identificador de usuario. Cambia la canción de Mia en `examples/typescript/music.mjs` y repite la prueba. Solo cambiarán las respuestas de Mia.

## Conecta un modelo en línea

En tu proyecto de servidor Node.js, instala Core y Zod para validar las entradas.

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

Configura `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en el servidor. Elige un modelo que permita exigir una función concreta y admita `parallel_tool_calls`. Guarda el código en `first.mjs` y ejecuta `node first.mjs`. **Las solicitudes tienen coste.**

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

La primera respuesta indica 12 botellas. El hilo recuerda la cantidad y la segunda respuesta indica que quedarían 6. La herramienta solo lee datos, así que siguen quedando 12. Usa un hilo por usuario.

## Más información

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [Aprobaciones](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
