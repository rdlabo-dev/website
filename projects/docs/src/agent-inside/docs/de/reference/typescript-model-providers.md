---
title: "Modellanbieter (TypeScript)"
sourceRevision: efeec42f171928d70b81b16a310e6bc6fd8d65f5ee90513739f9a21e554f6e21
---

Setzen Sie in `createAgent()` den Wert von `model` auf das vom Anbieter zurückgegebene Sprachmodell. Mit denselben Anbieter-Factories können Sie [einen Router und drei Modelle](typescript-models.md#route-questions-by-difficulty) erstellen.

## Anbieter wechseln

Ersetzen Sie `id` durch die Modell-ID Ihres Anbieters.

| Anbieter | Verbindung |
| --- | --- |
| OpenAI | `openai(id)` aus `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` aus `@ai-sdk/anthropic` |
| Google | `google(id)` aus `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) aus `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` aus `ai` |
| Workers AI-Binding | `workersProvider(env.AI, gatewayId, id)` aus `@agent-inside/core/cloudflare` |
| Mit Workers AI kompatibler Endpunkt | `createOpenAI({ baseURL, apiKey }).chat(id)` aus `@ai-sdk/openai` |
| LiteLLM | Richten Sie `createOpenAI({ baseURL, apiKey }).chat(id)` auf den kompatiblen Endpunkt aus |

`openai(id)` verwendet die Responses API. Verwenden Sie `openai.chat(id)` für Chat Completions-Endpunkte.

Der Adapter für das Workers AI-Binding verwendet die Responses API über ein konfiguriertes Gateway. Installieren Sie `@ai-sdk/openai`, übergeben Sie Ihr Workers AI-Binding und Ihre Gateway-ID und verwenden Sie eine OpenAI-Modell-ID wie `gpt-4.1`.

### Funktionen des Endpunkts prüfen

Prüfen Sie für jeden Endpunkt die Unterstützung für Toolaufrufe, Dateiformate, Verbrauchsmeldungen und typisierte Antworten. Ein separater Router benötigt nur Textgenerierung, um Stufe und Konfidenzwert als JSON zurückzugeben. Die [Transporttests](../../test/providers.mjs) verwenden offizielle SDKs mit lokalen Antworten.
