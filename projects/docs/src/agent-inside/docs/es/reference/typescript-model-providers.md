---
title: "Proveedores de modelos (TypeScript)"
sourceRevision: 60e42fb1bcc119c222d20048362be9429661c4cd032fdd34aae1123ca322a459
---

En `createAgent()`, asigna a `model` el modelo de lenguaje que devuelve el proveedor. Opcionalmente, pasa un modelo o una función de revisión como `reviewer`. Consulta los [tipos de modelos y el orden de selección del revisor](typescript-models.md) en la referencia de Core.

## Cambiar de proveedor

Sustituye `id` por el ID de modelo que usa tu proveedor.

| Proveedor | Cómo conectar |
| --- | --- |
| OpenAI | `openai(id)` de `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) de `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` de `ai` |
| Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)` de `@ai-sdk/openai` |
| LiteLLM | Apunta `createOpenAI({ baseURL, apiKey }).chat(id)` al endpoint compatible |

`openai(id)` usa la API Responses. Usa `openai.chat(id)` para endpoints de Chat Completions.

### Comprobar las capacidades del endpoint

Comprueba que el endpoint admita las llamadas a herramientas, los formatos de archivo y las respuestas tipadas. Las [pruebas de transporte](../../test/providers.mjs) usan SDK oficiales con respuestas locales.

## Compatibilidad con endpoints de decisión

TypeScript admite modelos de decisión de AI SDK v4 que responden preguntas de opción múltiple y exponen la decisión sin procesar, incluidos OpenAI, Google y AI Gateway. Para Claude, usa un modelo de lenguaje normal.

También puedes pasar estos adaptadores de servicios de decisión existentes como `reviewer`.

| Importar desde | Valor de `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` con el recurso Decisions del SDK de OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

El adaptador de Responses de Workers AI requiere un enlace de Workers AI, una puerta de enlace configurada y `@ai-sdk/openai`. Importa `workersProvider` de `@agent-inside/core/cloudflare` y pasa `workersProvider(env.AI, gatewayId, 'gpt-4.1')` como `model`. OpenAI se encarga de la generación y Workers Jev de la revisión.

## Proveedores de decisión personalizados

Una función [`DecisionProvider`](@agent-inside.core.md#decisionprovider) acepta un objeto de entrada y un `AbortSignal` opcional, y devuelve una promesa que se resuelve con la decisión.

| Campo | Tipo | Dirección | Significado |
| --- | --- | --- | --- |
| `instructions` | string | Entrada | Instrucciones de revisión. |
| `messages` | LanguageModelV4Prompt | Entrada | Conversación que se revisará. |
| `criteria` | Registro de cadenas | Entrada | Opciones permitidas y sus criterios. |
| `choice` | string o `null` | Salida | Clave seleccionada o resultado no concluyente. |
| `tokens` | number | Salida opcional | Consumo total de esta revisión. |
