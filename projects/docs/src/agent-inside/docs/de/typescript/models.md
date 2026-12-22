---
title: "Modelle · TypeScript"
sourceRevision: e639deee34d257d7a4dd016117b860953f7d9fae6ac79a97c14e78bf76cffc5e
---

Verwenden Sie für Tools ein Modell mit Unterstützung für Funktionsaufrufe. Standardmäßig prüft dasselbe Modell die vorgeschlagenen Aufrufe.

## Ein Modell anbinden

Setzen Sie `OPENAI_API_KEY` auf dem Server. Installieren Sie `@ai-sdk/openai@4` neben `@agent-inside/core`. Das Beispiel verwendet Ihr vorhandenes Tool `tables`.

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

Übergeben Sie ein zweites Modell als `reviewer`, um vorgeschlagene Aufrufe zu prüfen. Es teilt sich das Budget der Runde mit dem ersten Modell und sieht die Argumentbeschreibungen. Bei Abfragen über mehrere Tools sieht es auch Namen und Felder anderer autorisierter Lesetools. Änderungen erfordern weiterhin eine [Freigabe durch einen Menschen](../concepts/approval.md). Installieren Sie für Google `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

### Entscheidungsmodelle

Ein spezialisiertes Entscheidungsmodell kann Text prüfen. Der Agent stellt die Fragen und prüft die Antworten.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript akzeptiert Entscheidungsmodelle des AI SDK v4, die Auswahlfragen unterstützen und die ursprüngliche Entscheidungsantwort bereitstellen, darunter OpenAI, Google und AI Gateway. Für Claude verwenden Sie ein normales Sprachmodell. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Für vorhandene TypeScript-Verbindungen können Sie auch diese Adapter verwenden.

| Importieren aus | Als `reviewer` übergeben |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` mit der Decisions-Ressource des OpenRouter SDK v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Installieren Sie bei einer Workers AI-Bindung und konfiguriertem Gateway `@ai-sdk/openai` für den Responses-Adapter. Importieren Sie `workersProvider` aus `@agent-inside/core/cloudflare` und übergeben Sie `workersProvider(env.AI, gatewayId, 'gpt-4.1')` als `model`. So kombinieren Sie OpenAI-Generierung mit Prüfung durch Workers Jev. Ein explizites `reviewer` überschreibt diese Wahl.

Ein rein textbasierter Entscheidungsdienst kann keine Anhänge prüfen. Sind Tools sichtbar, weist das SDK Dateien vor der Generierung zurück. Wählen Sie ein Prüfmodell, das die Formate unterstützt, oder stellen Sie eine Frage ohne Tools. Implementieren Sie für eigene Anbindungen die Methode `doGenerate` des AI SDK.
