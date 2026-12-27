---
title: "Proveedores de modelos (TypeScript)"
sourceRevision: efeec42f171928d70b81b16a310e6bc6fd8d65f5ee90513739f9a21e554f6e21
---

En `createAgent()`, asigna a `model` el modelo de lenguaje que devuelve el proveedor. Puedes usar las mismas fábricas de proveedores para crear un [enrutador y tres modelos](typescript-models.md#route-questions-by-difficulty).

## Cambiar de proveedor

Sustituye `id` por el ID de modelo que usa tu proveedor.

| Proveedor | Cómo conectar |
| --- | --- |
| OpenAI | `openai(id)` de `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) de `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` de `ai` |
| Enlace de Workers AI | `workersProvider(env.AI, gatewayId, id)` de `@agent-inside/core/cloudflare` |
| Endpoint compatible con Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)` de `@ai-sdk/openai` |
| LiteLLM | Apunta `createOpenAI({ baseURL, apiKey }).chat(id)` al endpoint compatible |

`openai(id)` usa la API Responses. Usa `openai.chat(id)` para endpoints de Chat Completions.

El adaptador del enlace de Workers AI usa la API Responses a través de una puerta de enlace configurada. Instala `@ai-sdk/openai`, proporciona el enlace de Workers AI y el ID de la puerta de enlace y usa un ID de modelo de OpenAI como `gpt-4.1`.

### Comprobar las capacidades del endpoint

Comprueba que cada endpoint admita llamadas a herramientas, formatos de archivo, informes de consumo y respuestas tipadas. Un enrutador dedicado solo necesita generar texto para devolver el nivel y la confianza en JSON. Las [pruebas de transporte](../../test/providers.mjs) usan los SDK oficiales con respuestas locales.
