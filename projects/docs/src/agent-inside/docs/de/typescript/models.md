---
title: "Modell anbinden"
sourceRevision: 72fe4a0b1e59c289ee66d239644a9f69d9ab8449c3a27597c93b1d8435b67cc0
---

Beginnen Sie mit einem Modell. Standardmäßig prüft es auch vorgeschlagene Aufrufe. Wählen Sie für Tools ein Modell mit Funktionsaufrufen. Die Beispiele verwenden `OPENAI_API_KEY` aus Ihrer Serverumgebung und senden eine kostenpflichtige Anfrage. Unter [Einstieg](README.md#ask-in-chat) finden Sie Installation und eine Abfrage für Ihren Agenten.

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model: openai('gpt-4.1') })
const reply = await agent.run('Translate "dinner" into Japanese.')
if (reply.finishReason === 'completed') console.log(reply.text)
```

Die folgenden Ausschnitte ersetzen die obige Frage. Sie können `thread.run` mit denselben Optionen verwenden.

## Bild senden

Übergeben Sie JPEG-Bytes aus Ihrer App. Wählen Sie ein Modell, das Bilder akzeptiert.

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## Typisierte Antwort anfordern

Verwenden Sie `output` für die endgültige Modellantwort. Das Ergebnisschema des Tools beschreibt Dienstdaten. Für breite Kompatibilität verwenden Sie ein Objekt mit Pflichtfeldern ohne zusätzliche Eigenschaften.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Sie können `files` und `output` im selben Aufruf kombinieren. Prüfen Sie vor Nutzung der Ausgabe auf Unterbrechungen. Belege stammen vom Dienst und lösen keine weitere Generierung aus. Bei ungültiger typisierter Antwort wird im verbleibenden Budget einmal nur die Antwort erneut versucht. Ungültige Antworten werden nie gespeichert. Auch gültiges JSON kann falsche Angaben enthalten.

## Mehrere Dateien senden

Übergeben Sie Bilder, Audio und Dokumente gemeinsam in der gewünschten Reihenfolge. Verwenden Sie `File`, ein typisiertes `Blob` oder `{ mediaType, data: Uint8Array, filename? }`.

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

Begrenzen Sie vor dem SDK-Aufruf in der App Anzahl, Größe und zulässige Inhalte der Dateien. Prüfen Sie, ob Modell und Prüfer jedes Format unterstützen. Bei Anhängen stoppt eine AI SDK-Warnung zu einer nicht unterstützten Funktion die Runde, da sie eine fehlende Datei betreffen kann.

Generierung und Prüfung erhalten die Dateien bei jeder Inferenz dieser Runde. Der Thread speichert den Dialog und kann aus den Dateien abgeleitete Details enthalten. Die Anhänge selbst speichert er nie. Übergeben Sie sie bei Bedarf erneut. Der JSON-Chatendpunkt akzeptiert nur Text.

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

## App-Daten für eine Runde bereitstellen

Belassen Sie private Dienste und Berechtigungen in `context`. Damit das Modell die aktuelle Auswahl sieht, übergeben Sie nur die benötigten öffentlichen Felder.

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

| Ziel | Übergabe |
| --- | --- |
| Dem Modell vertrauenswürdige Regeln vorgeben | `instructions`, etwa `"Quote in JPY"` |
| Daten für diese Anfrage teilen | `ephemeral`, etwa das obige Restaurant |
| Eigenes Gespräch an `agent.run()` übergeben | `prior`, geordnete Paare wie `[["Dinner?", "How many guests?"]]` |

Diese drei Eingaben dürfen serialisiert zusammen maximal 16 KiB umfassen. Generierung und Prüfung sehen sie. Der Speicher kopiert die Felder nicht in den Verlauf, doch Antworten und Vorschläge können sie wiederholen. Threads und HTTP verwenden ihren eigenen Verlauf. Setzen Sie `instructions` und `ephemeral` beim serverseitigen Aufruf von `handle`. Der Client kann sie nicht im Anfragekörper setzen.

## Separaten Prüfer wählen

Übergeben Sie mit den vorhandenen `model` und `tools` ein zweites Modell als `reviewer`. Beide Modelle teilen das Rundenbudget. Der Prüfer sieht Beschreibungen der übergebenen Argumente und bei Abfragen mit mehreren Tools auch Namen und Feldnamen anderer autorisierter Lesefunktionen. Änderungen erfordern weiterhin menschliche Freigabe. Für Google installieren Sie `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

Für Textprüfungen können Sie ein eigenes Entscheidungsmodell verwenden. Der Agent stellt die Fragen und prüft die Antworten.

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

Dienste für Auswahlfragen können keine Anhänge prüfen. Ist ein Tool sichtbar, lehnt das SDK bei einem reinen Text-Auswahldienst Dateien vor der Generierung ab. Fragen mit Dateien ohne Tools funktionieren weiterhin. Wählen Sie einen Prüfer, der alle übergebenen Formate unterstützt. Implementieren Sie für eigene Verbindungen die Methode `doGenerate` des AI SDK.
