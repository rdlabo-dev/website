---
sourceRevision: 5cd580b8eee7b199cad134a2ed11bad21e8da8791adf6cc7004024616eafa0fa
title: Erste Schritte
---

## Chat und MCP offline testen

Welchen Song habe ich zuletzt gespeichert? Führen Sie das Musikbeispiel mit Node.js ab 22.19 und npm aus. Das Modell folgt einem Skript und der MCP-Client läuft lokal. Sie brauchen keinen API-Schlüssel.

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

Beide Wege rufen `lastSaved` auf. Die Sitzung bestimmt die Mediathek. Das Tool nimmt keine Benutzer-ID entgegen. Ändern Sie Mias Song in `examples/typescript/music.mjs` und starten Sie das Beispiel erneut. Nur Mias Antworten ändern sich.

## Ein Modell online anbinden

Installieren Sie in Ihrem Node.js-Serverprojekt Core und zur Eingabeprüfung Zod.

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

Setzen Sie `OPENROUTER_API_KEY` und `OPENROUTER_MODEL` auf dem Server. Wählen Sie ein Modell, das die Vorgabe einer bestimmten Funktion und `parallel_tool_calls` unterstützt. Speichern Sie den Code als `first.mjs` und führen Sie `node first.mjs` aus. **Die Anfragen sind kostenpflichtig.**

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

Die erste Antwort lautet 12 Flaschen. Der Thread merkt sich die Menge, daher lautet die zweite Antwort 6. Das Tool liest nur Daten, der Bestand bleibt bei 12. Verwenden Sie pro Person einen eigenen Thread.

## Weitere Anleitungen

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [Genehmigungen](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
