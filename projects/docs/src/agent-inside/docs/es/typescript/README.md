---
title: TypeScript
sourceRevision: 6f886fa06ab1433bba1f71b09c161220d8316bb978338d7e4bc3106db301e8e0
---

Pregunta por una mesa para cuatro y cambia el número de personas sin repetir la pregunta.

[Prueba el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) con **TypeScript** y **Mock model**. Selecciona **5 personas** para ver que solo quedan mesas a las 20:00. No necesitas instalar nada ni usar una clave de API.

## Consulta la disponibilidad

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

Puedes reutilizar tu [conexión](providers/README.md). Con [AI SDK](providers/README.md#ai-sdk), usa `const model = aiSdk(languageModel)` sin cambiar `createAgent` ni las herramientas.

Node.js 22.19+ · Chat Completions

Configura `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en el servidor. Elige un modelo que permita exigir una función concreta y admita `parallel_tool_calls`. **La generación y la revisión tienen coste.**

Archivo: `first.mjs` → `node first.mjs`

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

Para cuatro hay mesa a las 19:00 o las 20:00 y para seis solo a las 20:00. La redacción puede variar. Cambia `guests <= 4` por `guests <= 6` para ofrecer los mismos horarios a ambos grupos.

Pregunta «¿Para seis mañana?». Comprueba que se explica que solo hay datos de esta noche y que no se afirma nada sobre mañana. [Revisión](../architecture.md#the-turn-loop)

## Integración en la aplicación

Usa una [consulta limitada a los permisos del usuario](http.md#pass-private-context-to-a-read). Mantén privadas las [conversaciones](conversations.md) y comparte la consulta por [MCP](mcp.md). Consultar no reserva mesa. Solicita [aprobación](confirmation.md) para los cambios.
