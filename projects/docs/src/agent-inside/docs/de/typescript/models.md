---
title: "Modelle · TypeScript"
sourceRevision: 3c2836fa9699280c6b26b77ba8575695c60f7a8ac357d7fe1b3ee53144be6566
---

Verwenden Sie für Tools ein Modell mit Unterstützung für Funktionsaufrufe. Standardmäßig prüft dasselbe Modell die vorgeschlagenen Aufrufe.

## Ein Modell anbinden

Setzen Sie `OPENAI_API_KEY` auf dem Server. Installieren Sie `@ai-sdk/openai` neben `@agent-inside/core`. Das Beispiel verwendet Ihr vorhandenes Tool `tables`.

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

[Dateien und typisierte Antworten](inputs.md) · [Anfragekontext](../guides/context.md)

## Verbindung wechseln

Verwenden Sie ein `LanguageModelV4`-Modell des AI SDK.

| Anbieter | Verbindung |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `anthropic(id)` aus `@ai-sdk/anthropic` |
| Google | `google(id)` aus `@ai-sdk/google` |
| OpenRouter | [Playground-Anbieter](../../playground) |
| Vercel | `gateway(id)` aus `ai` |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | Konfigurierten kompatiblen Endpunkt verwenden |

`openai(id)` verwendet die Responses API. Verwenden Sie `openai.chat(id)` für Chat Completions-Endpunkte.

Der Funktionsumfang hängt von Modell und Endpunkt ab. Die [Transporttests](../../test/providers.mjs) verwenden die offiziellen SDKs mit lokalen Antworten.

## Separaten Prüfer wählen

Um vorgeschlagene Aufrufe mit Google zu prüfen, installieren Sie `@ai-sdk/google` und setzen Sie neben `OPENAI_API_KEY` auch `GOOGLE_GENERATIVE_AI_API_KEY`. Dieses Beispiel verwendet Ihr Tool `tables`.

```ts
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'
import { google } from '@ai-sdk/google'

const model = openai('gpt-4.1')
const reviewer = google('gemini-2.5-flash')
const agent = createAgent({ model, reviewer, tools: { tables } })
```

Die Prüfung nutzt dasselbe Rundenbudget. Der Prüfer sieht Argumentbeschreibungen und bei Abfragen mit mehreren Tools auch Namen und Felder anderer autorisierter Lesezugriffe. Änderungen erfordern standardmäßig weiterhin eine [menschliche Freigabe](../guides/approval.md).

### Entscheidungsmodelle

Ersetzen Sie für Textprüfungen die obige Zuweisung an `reviewer` durch `const reviewer = google.decisionModel('gemini-decision-2')`. Der Agent stellt die Fragen und prüft die Antworten.

TypeScript akzeptiert Entscheidungsmodelle des AI SDK v4, die Auswahlfragen unterstützen und die ursprüngliche Entscheidungsantwort bereitstellen, darunter OpenAI, Google und AI Gateway. Für Claude verwenden Sie ein normales Sprachmodell. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Für vorhandene TypeScript-Verbindungen können Sie auch diese Adapter verwenden.

| Importieren aus | Als `reviewer` übergeben |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` mit der Decisions-Ressource des OpenRouter SDK v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Installieren Sie bei einer Workers AI-Bindung und konfiguriertem Gateway `@ai-sdk/openai` für den Responses-Adapter. Importieren Sie `workersProvider` aus `@agent-inside/core/cloudflare` und übergeben Sie `workersProvider(env.AI, gatewayId, 'gpt-4.1')` als `model`. So kombinieren Sie OpenAI-Generierung mit Prüfung durch Workers Jev. Ein explizites `reviewer` überschreibt diese Wahl.

Ein rein textbasierter Entscheidungsdienst kann keine Anhänge prüfen. Sind Tools sichtbar, weist das SDK Dateien vor der Generierung zurück. Wählen Sie ein Prüfmodell, das die Formate unterstützt, oder stellen Sie eine Frage ohne Tools. Implementieren Sie für eigene Anbindungen die Methode `doGenerate` des AI SDK.

### Eigene Entscheidungsanbieter

Ein `DecisionProvider` erhält ein Eingabeobjekt und ein optionales `AbortSignal`. Liefern Sie ein Promise mit der Entscheidung.

| Feld | Typ | Richtung | Bedeutung |
| --- | --- | --- | --- |
| `instructions` | string | Eingabe | Prüfanweisungen. |
| `messages` | LanguageModelV4Prompt | Eingabe | Zu prüfendes Gespräch. |
| `criteria` | Zuordnung von Zeichenketten | Eingabe | Zulässige Auswahlmöglichkeiten und Kriterien. |
| `choice` | string oder `null` | Ausgabe | Gewählter Schlüssel oder uneindeutiges Ergebnis. |
| `tokens` | number | Optionale Ausgabe | Gesamtverbrauch der Prüfung. |
