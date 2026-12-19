---
title: TypeScript
sourceRevision: 6f886fa06ab1433bba1f71b09c161220d8316bb978338d7e4bc3106db301e8e0
---

Fragen Sie nach einem Tisch für vier und ändern Sie dann nur die Personenzahl.

[Probieren Sie den Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) mit **TypeScript** und **Mock model** aus. Wählen Sie **5 Gäste**. Nun ist nur noch 20 Uhr verfügbar. Sie benötigen weder eine Installation noch einen API-Schlüssel.

## Nach einem Tisch fragen

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

Nutzen Sie Ihre [Modellverbindung](providers/README.md). Für [AI SDK](providers/README.md#ai-sdk) setzen Sie `const model = aiSdk(languageModel)`. Lassen Sie `createAgent` und die Tools unverändert.

Node.js 22.19+ · Chat Completions

Setzen Sie `OPENROUTER_API_KEY` und `OPENROUTER_MODEL` auf dem Server. Wählen Sie ein Modell, das die Vorgabe einer Funktion und `parallel_tool_calls` unterstützt. **Generierung und Prüfung sind kostenpflichtig.**

Datei: `first.mjs` → `node first.mjs`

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

Für vier gibt es 19 oder 20 Uhr, für sechs nur 20 Uhr. Der Wortlaut kann variieren. Ersetzen Sie `guests <= 4` durch `guests <= 6`, um beiden Gruppen dieselbe Auswahl zu geben.

Fragen Sie nun „Für sechs morgen?“. Die Antwort sollte erklären, dass nur Zeiten für heute Abend bekannt sind, und keine Aussage zu morgen machen. [Prüfung](../architecture.md#the-turn-loop)

## In die App integrieren

Nutzen Sie eine [Suche mit den Rechten des Aufrufers](http.md#pass-private-context-to-a-read). Trennen Sie [Gespräche](conversations.md) pro Gast und teilen Sie die Suche über [MCP](mcp.md). Eine Suche reserviert keinen Tisch. Fordern Sie für Änderungen eine [Bestätigung](confirmation.md) an.
