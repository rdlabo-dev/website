---
title: "Modellanbieter (TypeScript)"
sourceRevision: 60e42fb1bcc119c222d20048362be9429661c4cd032fdd34aae1123ca322a459
---

Setzen Sie in `createAgent()` den Wert von `model` auf das vom Anbieter zurückgegebene Sprachmodell. Optional können Sie ein Prüfmodell oder eine Prüffunktion als `reviewer` übergeben. Die Core-Referenz erläutert [Modelltypen und Auswahlreihenfolge der Prüfer](typescript-models.md).

## Anbieter wechseln

Ersetzen Sie `id` durch die Modell-ID Ihres Anbieters.

| Anbieter | Verbindung |
| --- | --- |
| OpenAI | `openai(id)` aus `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` aus `@ai-sdk/anthropic` |
| Google | `google(id)` aus `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) aus `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` aus `ai` |
| Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)` aus `@ai-sdk/openai` |
| LiteLLM | Richten Sie `createOpenAI({ baseURL, apiKey }).chat(id)` auf den kompatiblen Endpunkt aus |

`openai(id)` verwendet die Responses API. Verwenden Sie `openai.chat(id)` für Chat Completions-Endpunkte.

### Funktionen des Endpunkts prüfen

Prüfen Sie, ob Ihr Endpunkt Tool-Aufrufe, Dateiformate und typisierte Antworten unterstützt. Die [Transporttests](../../test/providers.mjs) nutzen offizielle SDKs mit lokalen Antworten.

## Unterstützung für Decisions-Endpunkte

TypeScript unterstützt AI SDK v4-Entscheidungsmodelle, die Multiple-Choice-Fragen bearbeiten und die Rohentscheidung bereitstellen, etwa OpenAI, Google und AI Gateway. Nutzen Sie für Claude ein reguläres Sprachmodell.

Sie können auch diese Adapter für vorhandene Entscheidungsdienste als `reviewer` übergeben.

| Importieren aus | Wert von `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` mit der Decisions-Ressource des OpenRouter SDK v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Der Workers AI Responses-Adapter benötigt ein Workers AI-Binding, ein konfiguriertes Gateway und `@ai-sdk/openai`. Importieren Sie `workersProvider` aus `@agent-inside/core/cloudflare` und übergeben Sie `workersProvider(env.AI, gatewayId, 'gpt-4.1')` als `model`. OpenAI übernimmt die Generierung und Workers Jev die Prüfung.

## Eigene Entscheidungsanbieter

Eine Funktion vom Typ [`DecisionProvider`](@agent-inside.core.md#decisionprovider) akzeptiert ein Eingabeobjekt und optional `AbortSignal` und gibt ein Promise zurück, das die Entscheidung liefert.

| Feld | Typ | Richtung | Bedeutung |
| --- | --- | --- | --- |
| `instructions` | string | Eingabe | Prüfanweisungen. |
| `messages` | LanguageModelV4Prompt | Eingabe | Zu prüfendes Gespräch. |
| `criteria` | Zuordnung von Zeichenketten | Eingabe | Zulässige Auswahlmöglichkeiten und Kriterien. |
| `choice` | string oder `null` | Ausgabe | Gewählter Schlüssel oder uneindeutiges Ergebnis. |
| `tokens` | number | Optionale Ausgabe | Gesamtverbrauch der Prüfung. |
