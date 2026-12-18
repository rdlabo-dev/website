---
title: "Vercel AI Gateway"
sourceRevision: afb491f5541ab80acc7e074b6a7cc0da5ce50552b12c4f04629fb0173d8e8f17
---

Conserva las `tools` de la [consulta de mesas](../README.md#ask-about-a-table). Usa el punto de entrada de AI SDK para enviar la conversación a través de tu pasarela.

Instala el núcleo con `ai@^6.0.191` y `zod@^4.5.4`. Configura `AI_GATEWAY_API_KEY` en el servidor. Esta configuración requiere una clave explícita de Gateway API, incluso en Vercel. Realiza solicitudes de pago. No se necesitan credenciales de OpenRouter ni de Workers.

El proveedor puede compartirse entre solicitudes. Crea las herramientas y el hilo para la conversación autorizada.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { vercelGateway } from '@agent-inside/core/vercel';

const key = process.env.AI_GATEWAY_API_KEY;
if (!key) throw new Error('Set AI_GATEWAY_API_KEY');
const provider = vercelGateway(key);

const agent = createAgent({ model: aiSdk(provider), tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens, turn.usage.cost);
```

Para un servidor, reemplace el “sample venue” por un lector de tipo “user-scoped”. [Asegúrelo con un hilo.](../conversations.md#continue-a-thread) debe pertenecer al mismo usuario y al mismo inquilino antes de que se pueda continuar con las solicitudes.

La clasificación y la revisión se envían a `typesafe-ai/jev` a través de [Las decisiones de Vercel son API.](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-decisions). AI SDK 6 se encarga de la generación de información y de la llamada a las herramientas correspondientes. Los niveles predeterminados son `openai/gpt-4.1-mini`, `openai/gpt-4.1` y `openai/gpt-5`. Es posible anular un nivel con el uso de `aiSdk(provider, { routine: 'openai/gpt-4.1' })`.

Los costos reportados por Gateway incluyen decisiones y generaciones. Si algún costo no está disponible, y no se proporciona ningún valor correspondiente a [tarifas](../usage.md#usage-and-cost), entonces el costo total de esa ronda será `null`.
