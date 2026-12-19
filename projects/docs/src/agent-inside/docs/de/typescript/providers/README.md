---
title: "Verbindung auswählen"
sourceRevision: f3529c378c96b3438d53c56b8cad42b72b7eb84efc6eecd55f1f0b9b024766a5
---

Behalten Sie bei einem Modellwechsel die [Abfrage freier Tische](../README.md#ask-about-a-table) bei. Wählen Sie die bereits auf Ihrem Server verfügbare Verbindung.

Beginnen Sie mit dem [direkter Chat Completions-Adapter](chat-completions.md), wenn Ihr Endpunkt die Auswahl der erzwungenen Funktionen und `parallel_tool_calls` unterstützt. Wenn Ihre App bereits ein AI SDK-Modell verwendet, behalten Sie es und verwenden Sie das [AI SDK Adapter](#ai-sdk). Beide Pfade akzeptieren die gleichen Anwendungswerkzeuge.

| Durchführung | Antwortmodelle | Klassifikation und Überprüfung (Jev) |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| [Chat Completions](chat-completions.md) | OpenAI-kompatibles Textmodell | Separater Funktionsaufruf am selben oder einem anderen Endpunkt |
| [AI SDK](#ai-sdk) | Ein oder mehrere kompatible Tool-Call-Modelle | `aiSdkDecisions(model)` oder Ihre Entscheidungsfunktion |
| [OpenRouter](openrouter.md) | OpenRouter AI SDK Anbieter | `openRouterJev(client.alpha.decisions)` |
| [Vercel AI Gateway](vercel.md) | AI SDK Gateway | Gateway-Entscheidungen mit `typesafe-ai/jev` |
| [Cloudflare AI](cloudflare.md) | Workers AI Bindung | `workersJev(env.AI, env.GATEWAY_ID)` |

Der Root-Eintrag akzeptiert direkte Anbieter ohne AI SDK oder Zod. Importieren Sie für ein AI SDK-Modell `aiSdk` aus `@agent-inside/core/ai-sdk`. Behalten Sie die Root Factory und die gleichen Anwendungswerkzeuge. Der Kern benötigt keine Cloudflare-Laufzeit oder keinen OpenRouter-Client.

Bei einem Modell überspringt automatisches Routing die Klassifizierung, wenn kein Lesezugriff auszuwählen ist. Generierung und Prüfung laufen weiter. Ein expliziter Klassifikator erhält die Anfrage trotzdem. Die AI SDK-Voreinstellung benötigt ein Modell für strukturierte Entscheidungen. Ein eigenes `defineProvider` braucht nur `generate` und Modellfähigkeiten. Der Standardadapter fordert eine einzige Funktion namens `decide` an. Übergeben Sie für einen eigenen Klassifizierungs- und Prüfdienst explizit `decide`. Die direkte Laufzeit erfordert Funktionsaufrufe auch bei Textantworten. Nur deklarierte Lesetools kommen für Pflichtabfragen infrage. Fehlen sie, stoppt der Durchlauf vor weiterer Generierung.

## Was gleich bleibt

Verwenden Sie `createAgent({ model, tools })` an der Wurzel für direkte Verbindungen und `aiSdk(...)`. Registrieren Sie Tools mit `tool({ kind: ToolKind.Read, ... })`, `ToolKind.Action` oder `ToolKind.Proposal` auf jedem Preset. Verwenden Sie `thread.run(message)` und lesen Sie `turn.text`, `turn.usage` und `turn.trace` über Anbieter hinweg. Verwenden Sie [Scoped Threads](../conversations.md#continue-a-thread) für Persistenz. Ein einfaches `budget: { limitTokens, usedTokens }` funktioniert über Presets hinweg.

Die Root-API gibt einen String in `text` für `agent.run` und `thread.run` zurück. Beide Transporte geben [Aktionsantworten](../conversations.md#actions-and-existing-tools) direkt zurück. Verwenden Sie [typisierte Antworten](../structured.md) für anwendungsspezifische Ergebnisse.

## Wann der Transport wichtig ist

|                       | AI SDK-Modelle, OpenRouter, Vercel | Direkte Workers-Bindung |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Anwendungswerkzeuge | Mit Core `tool` deklarieren | Deklarieren Sie die Operation mit `ToolKind` |

Verwenden Sie ohne AI SDK den [Worker-Handler ohne SDK](../../../examples/typescript/worker.mjs). Nutzen Sie `enabled` für App-Tools. Wählen Sie für anbieterseitig ausgeführte Tools vor dem Aufruf einen Agenten nur mit erlaubten Tools. Verwenden Sie einen [Ansichtsplan](../screen.md) für UI-Vorschläge und ansichtsspezifische Darstellung.

## AI SDK

Beginnen Sie mit einem AI SDK-Modell, das Tool-Aufrufe und strukturierte Ausgaben unterstützt. Verwenden Sie die gleiche Instanz für alle drei Ebenen und für Routing und Überprüfung. Jede Stufe macht immer noch ihren eigenen abrechenbaren Aufruf.

```ts
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import type { LanguageModel } from 'ai';
import { z } from 'zod';

export function connect(languageModel: LanguageModel, count: (sku: string) => number) {
  const model = aiSdk(languageModel);
  const tools = {
    stock: tool({
      kind: ToolKind.Read,
      description: 'Check stock by SKU',
      inputSchema: z.object({ sku: z.string() }),
      outputSchema: z.number().int(),
      execute: ({ sku }) => count(sku),
    }),
  };
  return createAgent({ model, tools });
}
```

Ersetzen Sie für eine direkte Verbindung Modellerstellung und Import. Behalten Sie Katalog, Autorisierung und Freigabespeicher bei. Konfigurieren Sie Prüfrouting und Modellstufen an der Verbindung.

Ein einzelnes `aiSdk(languageModel)` überspringt reine Schwierigkeitseinstufungen, auch wenn Sie `jev` zur Protokollierung umschließen. Übergeben Sie `aiSdk({ models, jev })` für einen expliziten Klassifikator.

Für gehostete Tools, benutzerdefinierte Ebenen oder die OpenRouter und Vercel Presets verwenden Sie `createAgent({ model: aiSdk(provider), tools })`. Beispielsweise kann der Anbieter `{ models: { routine, reasoning, advanced }, jev: aiSdkDecisions(reviewer) }` liefern. Wählen Sie Modelle nach ihren Fähigkeiten und den tatsächlichen Preisen aus. Platzieren Sie das günstigste geeignete Modell in `routine`. OpenRouter liest den Modellkatalog standardmäßig. Übergeben Sie `openRouter(key, { pricing: false })`, um die Kataloganforderung zu überspringen. Wenn der Katalog nicht verfügbar ist oder länger als eine Sekunde dauert, verwendet die Laufzeit manuelle Raten und behält ansonsten die konfigurierte Reihenfolge bei.

Der AI SDK-Adapter bittet um Vertrauen bei Routing-Entscheidungen. Eine fehlende Punktzahl kann nicht die Routinestufe auswählen oder eine bestimmte Lesezugriff erzwingen. Bewertungen bleiben kategorisch.

Eine benutzerdefinierte Jev-Verbindung erhält `{ state, questions }` und ein optionales `AbortSignal` als zweites Argument und gibt `{ answers, tokens }` mit optionalem Modell, Input/Output-Zählen und Kosten zurück. Siehe die verlinkten Anbieterbeispiele für Arbeitskonfigurationen.

### Zeitlimits für Workers-Anfragen

Für den strukturierten Workers AI-Provider beginnt `workersProvider(ai, gatewayId, { deadlineMs: 100_000 })` eine neue Deadline pro Provider-Verbindung. Klassifizierung und Erzeugung teilen sich die verbleibende Zulage. Der Pro-Call `timeoutMs` begrenzt immer noch jede Generation. Verwenden Sie entweder eine relative Dauer oder ein absolutes `deadline`. Das Gateway-Timeout storniert keine Anwendungstools.

## Eigenen Modelldienst anbinden

Verwenden Sie `defineProvider` aus `@agent-inside/core/provider`, um eine Entscheidungsfunktion und ein Tool-Calling-Modell bereitzustellen. Der Adaptereintrag hat keine SDK-Abhängigkeit.

```ts
const model = defineProvider({
  models: 'inventory-model',
  capabilities: { 'inventory-model': { tools: true, maxOutputTokens: true } },
  decide,
  generate,
});
const agent = createAgent({ model, tools });
```

`decide(input, signal)` beantwortet die mitgelieferten Auswahlfragen für Routing und Überprüfung. `generate(query)` erhält das ausgewählte Modell, Nachrichten in `input`, Werkzeugdeklarationen, einen optional erforderlichen Tool-Namen und das Löschungssignal. Callbacks mit analysierten Argumenten und Berichtstoken-Nutzung auf beiden Pfaden. Erzwingen Sie `query.maxOutputTokens`, wann immer Sie geliefert werden.

Für gestuftes Routing übergeben Sie `models: { routine, reasoning, advanced }` und deklarieren Sie Fähigkeiten für jede Modell-ID. Die Laufzeit fördert ein Tier zum nächsten fähigen Tier vor der Klassifizierung, einschließlich für Retries und Zusammenfassungen. Die erweiterte Ebene muss Tools unterstützen, da sogar die endgültige Antwort ein Tool verwendet. Wenn es keine explizite Ausgabeobergrenze erzwingen kann, wird der Lauf vor der Inferenz abgelehnt.

## Anhänge mit AI SDK-Modellen

Angabe der akzeptierten MIME-Typen und des Gesamtbytelimits für jedes förderfähige Modell. Verwenden Sie die vom SDK gemeldete Modell-ID. Halten Sie IDs einzigartig über alle Anbieter.

```ts
const agent = createAgent({
  model: aiSdk({
    models: { routine: small, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
  }),
});

const result = await agent.run({
  content: [
    { type: 'text', text: 'Describe the label.' },
    { type: 'image', mediaType: 'image/png', data: pngBytes },
  ],
});
```

Verwenden Sie vertrauenswürdige, validierte Bytes (`Uint8Array`) für Bild-, Audio- und Dateiteile. Der Host überprüft die Übereinstimmung der Datei mit dem deklarierten MIME-Typ. Jede Anfrage akzeptiert bis zu 32 Teile und 10 MiB binäre Daten. Die prompten Limits des Anbieters gelten weiterhin. Wenn kein Modell alle Anhänge akzeptiert, wird die Anforderung vor dem Laden der Historie abgelehnt. Bei Anfragen mit Anhängen stoppt jede SDK `unsupported`-Warnung die Generierung. Die Nutzung zählt immer noch. Die Laufzeit verwirft die Antwort und alle vorgeschlagenen Operationen, da die Anbieter ihre eigenen Warnhinweise auswählen. Wenn die Schwierigkeit die verfügbaren Ebenen übersteigt, stoppt die Erzeugung.

Standardmäßig erhält nur das Generationsmodell die Bytes. Textrezensenten können Relevanz und geschäftliche Beweise überprüfen, können jedoch keine Transkription oder visuelle Beobachtung überprüfen. Die Konversationshistorie hält Platzhalter und die Antwort, die sensible Informationen enthalten können. Senden Sie den Anhang erneut für eine neue Inspektion. Für die Wiederherstellung konfigurieren Sie [Artefaktspeicher](../execution.md#durable-attachments).

### Bilder und Audio prüfen

Um eine Transkription, visuelle Beobachtung oder vorgeschlagene Operation mit der ursprünglichen Eingabe zu vergleichen, entscheiden Sie sich für einen separaten vertrauenswürdigen Reviewer. Deklarieren Sie die akzeptierten MIME-Typen und das Gesamtbyte-Limit unabhängig von der Erzeugung.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk, aiSdkDecisions } from '@agent-inside/core/ai-sdk';

const agent = createAgent({
  model: aiSdk({
    models: { routine: vision, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
    reviewMedia: {
      mediaTypes: ['image/png'],
      maxBytes: 500_000,
      decide: aiSdkDecisions(trustedReviewer),
    },
  }),
});
```

Jede Vorschlagsüberprüfung kann die Anhänge erneut senden. Konfigurieren Sie nur einen Dienst, der berechtigt ist, sowohl die ursprüngliche Eingabe als auch den Überprüfungsnachweis zu erhalten. Ein benutzerdefinierter Entscheidungsaufruf erhält eine neue bestellte Kopie in `input.media`, einschließlich Textteilen. Klassifikation, Verdichtung und Text-Only-Windungen verwenden weiterhin `jev` ohne Medien. Eine Überprüfung kann eine Operation ablehnen. Genehmigungs- und Anwendungsberechtigungen bleiben für ein Schreiben notwendig.

Wenn die Medienüberprüfung aktiviert ist, muss jeder Anhang ein zugelassenes Bild oder Audioclip sein. Ein Dateiteil, ein nicht unterstützter MIME-Typ oder eine übermäßige Bytezahl lehnt die Anforderung vor der Inferenz ab. Eine SDK-Warnung ohne Unterstützung macht das Urteil ungültig und die Verwendung zählt immer noch. Die Operation kann nicht mit einem reinen Text-Fallback fortgesetzt werden.

Für einen benutzerdefinierten Überprüfungs-Callback deklarieren Sie den Anbieter mit `satisfies ModelProvider` von `@agent-inside/core/ai-sdk`, sodass TypeScript auf die Entscheidungseingangs- und -signal zurückschließt.

## Unterstützung für Anhänge prüfen

Nach dem Bauen, laufen `node --test sdk/typescript/core/test/media-providers.test.mjs`. Dieser überprüft die serialisierten Anfragen von OpenAI Chat and Responses, Gemini, Vertex Express, Anthropic und OpenRouter mit einem Offline-Transport. Es umfasst JPEG, PNG, bestellte Paare, Aktions- und Antwortüberprüfung sowie die Ablehnung der Ausführung nach einer ungültigen Überprüfung. WAV-Checks umfassen Chat, Gemini, Vertex und OpenRouter. Ein Adapter, der Bytes akzeptiert, legt nicht die Fähigkeiten eines bestimmten Modells fest.

Bereiten Sie für einen **bezahlt** Opt-in-Check zwei synthetische, feste blaue Bilder desselben Artikels vor. Geben Sie ein Modell an, das für Bildeingabe, Toolaufrufe und strukturierte Überprüfung konfiguriert ist. Führen Sie jeden Fall separat unter den Ausgabenlimits Ihres Anbieters aus.

```js
import { readFile } from 'node:fs/promises';
import { checkLabels } from './eval/media.mjs';

const jpg = { mediaType: 'image/jpeg', data: await readFile('blue.jpg') };
const png = { mediaType: 'image/png', data: await readFile('blue.png') };
for (const images of [[jpg], [png], [jpg, png]]) {
  console.log(await checkLabels(model, images));
}
```

Der Check erfordert genau einen Lookup für Blau und eine endgültige Zählung von 17. Bei mehreren Bildern angeben, ob sie verschiedene Produkte oder unterschiedliche Ansichten eines Produkts zeigen. Ein abgeschlossener Lauf allein kann keinen korrekten Lookup herstellen.
