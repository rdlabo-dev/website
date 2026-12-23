---
title: "Modelos · TypeScript"
sourceRevision: 3c2836fa9699280c6b26b77ba8575695c60f7a8ac357d7fe1b3ee53144be6566
---

Para usar herramientas, elige un modelo que admita llamadas a funciones. Por defecto, el mismo modelo revisa las llamadas propuestas.

## Conectar un modelo

Configura `OPENAI_API_KEY` en el servidor. Instala `@ai-sdk/openai` junto con `@agent-inside/core`. El ejemplo usa tu herramienta `tables` existente.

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

Para revisar con Google las llamadas propuestas, instala `@ai-sdk/google` y configura `GOOGLE_GENERATIVE_AI_API_KEY` junto con `OPENAI_API_KEY`. Este ejemplo usa tu herramienta `tables`.

```ts
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'
import { google } from '@ai-sdk/google'

const model = openai('gpt-4.1')
const reviewer = google('gemini-2.5-flash')
const agent = createAgent({ model, reviewer, tools: { tables } })
```

La revisión comparte el presupuesto del turno. El revisor ve las descripciones de los argumentos y, en consultas con varias herramientas, los nombres y campos de otras lecturas autorizadas. Por defecto, los cambios siguen requiriendo [aprobación humana](../guides/approval.md).

### Modelos de decisión

Para revisar texto, sustituye la asignación anterior de `reviewer` por `const reviewer = google.decisionModel('gemini-decision-2')`. El agente plantea las preguntas y comprueba las respuestas.

TypeScript admite modelos de decisión de AI SDK v4 que acepten preguntas de opción múltiple y expongan la respuesta de decisión original, incluidos OpenAI, Google y AI Gateway. Para Claude usa un modelo de lenguaje normal. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Para una conexión TypeScript existente también puedes usar estos adaptadores.

| Importar de | Pasar como `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` con el recurso Decisions del SDK de OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Con una vinculación de Workers AI y una puerta de enlace configurada instala `@ai-sdk/openai` para el adaptador Responses. Importa `workersProvider` de `@agent-inside/core/cloudflare` y pasa `workersProvider(env.AI, gatewayId, 'gpt-4.1')` como `model`. Así combinas generación de OpenAI con revisión de Workers Jev. Un `reviewer` explícito sustituye esa selección.

Un servicio de decisión que solo procesa texto no puede revisar adjuntos. Si hay herramientas visibles, el SDK rechaza los archivos antes de la generación. Elige un revisor compatible con los formatos o haz una pregunta sin herramientas. Para conexiones propias, implementa el método `doGenerate` de AI SDK.

### Proveedores de decisiones personalizados

Un `DecisionProvider` recibe un objeto de entrada y una señal `AbortSignal` opcional. Devuelve una promesa que contenga la decisión.

| Campo | Tipo | Dirección | Significado |
| --- | --- | --- | --- |
| `instructions` | string | Entrada | Instrucciones de revisión. |
| `messages` | LanguageModelV4Prompt | Entrada | Conversación que se revisará. |
| `criteria` | Registro de cadenas | Entrada | Opciones permitidas y sus criterios. |
| `choice` | string o `null` | Salida | Clave seleccionada o resultado no concluyente. |
| `tokens` | number | Salida opcional | Consumo total de esta revisión. |
