---
title: "Modelos · TypeScript"
sourceRevision: e639deee34d257d7a4dd016117b860953f7d9fae6ac79a97c14e78bf76cffc5e
---

Para usar herramientas, elige un modelo que admita llamadas a funciones. Por defecto, el mismo modelo revisa las llamadas propuestas.

## Conectar un modelo

Configura `OPENAI_API_KEY` en el servidor. Instala `@ai-sdk/openai@4` junto con `@agent-inside/core`. El ejemplo usa tu herramienta `tables` existente.

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[Archivos y respuestas tipadas](inputs.md) · [Contexto de la solicitud](../guides/context.md)

## Cambiar de conexión

Usa un modelo `LanguageModelV4` de AI SDK.

| Proveedor | Conexión |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [Proveedor del Playground](../../playground) |
| Vercel | `gateway(id)` de `ai` |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | Usa un endpoint compatible configurado |

`openai(id)` usa la API Responses. Usa `openai.chat(id)` para endpoints de Chat Completions.

Las funciones disponibles dependen del modelo y del endpoint. Las [pruebas de transporte](../../test/providers.mjs) usan los SDK oficiales con respuestas locales.

## Elegir un revisor independiente

Pasa un segundo modelo como `reviewer` para revisar las llamadas propuestas. Comparte el presupuesto del turno y puede ver las descripciones de los argumentos. En consultas con varias herramientas también puede ver los nombres y campos de otras lecturas autorizadas. Los cambios siguen requiriendo [aprobación humana](../concepts/approval.md). Para Google, instala `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

### Modelos de decisión

Un modelo de decisión especializado puede revisar texto. El agente plantea las preguntas y comprueba las respuestas.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript admite modelos de decisión de AI SDK v4 que acepten preguntas de opción múltiple y expongan la respuesta de decisión original, incluidos OpenAI, Google y AI Gateway. Para Claude usa un modelo de lenguaje normal. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Para una conexión TypeScript existente también puedes usar estos adaptadores.

| Importar de | Pasar como `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` con el recurso Decisions del SDK de OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Con una vinculación de Workers AI y una puerta de enlace configurada instala `@ai-sdk/openai` para el adaptador Responses. Importa `workersProvider` de `@agent-inside/core/cloudflare` y pasa `workersProvider(env.AI, gatewayId, 'gpt-4.1')` como `model`. Así combinas generación de OpenAI con revisión de Workers Jev. Un `reviewer` explícito sustituye esa selección.

Un servicio de decisión que solo procesa texto no puede revisar adjuntos. Si hay herramientas visibles, el SDK rechaza los archivos antes de la generación. Elige un revisor compatible con los formatos o haz una pregunta sin herramientas. Para conexiones propias, implementa el método `doGenerate` de AI SDK.
