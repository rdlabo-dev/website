---
title: "Cloudflare AI"
sourceRevision: f316611107f363359f60bba321389dce52f4d956c365bdf7d4a52cdbd1a721c5
---

Verwenden Sie die KI-Bindung Ihres Workers mit `tools` aus der [Abfrage freier Tische](../README.md#ask-about-a-table).

## Direkte Bindung

Übergeben Sie die Workers-Verbindung als Agentenmodell. Installieren Sie `zod@^4.5.4` für die Workers AI Bindung. Es validiert die Antwort des Anbieters ohne AI SDK. Konfigurieren Sie die `AI`-Bindung und `GATEWAY_ID` Ihres Workers und aktivieren Sie dann Jev im Gateway. Die Bindung behandelt die Klassifizierung, Generierung und Überprüfung.

```js
import { createAgent } from '@agent-inside/core';
import { workersProvider } from '@agent-inside/core/cloudflare';

// Innerhalb des authentifizierten Worker-Handlers, wo env verfügbar ist.
const model = workersProvider(env.AI, env.GATEWAY_ID);
const agent = createAgent({ model, tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens);
```

Behalten Sie Importe im Modulumfang und führen Sie das Beispiel in Ihrem Handler aus. Ersetzen Sie den Beispielort durch einen autorisierten Service und [Umfang des Speichers](../conversations.md#continue-a-thread) für Follow-ups. Verwenden Sie `turn.text` für die Anzeige. Konfigurieren Sie ein [Klagebeantwortung](../conversations.md#actions-and-existing-tools), um ein erfolgreiches Schreiben zu formatieren.

Um die AI SDK-Abhängigkeit vollständig zu überspringen, verwenden Sie die [Direktarbeiter-Handler](../../../examples/typescript/worker.mjs) mit `createAgent` und Zod 4. Die Restaurant-App verwendet einen [Custom Request Schema und Scoped Reads](../tools.md#define-tools-that-share-a-scope) über den gleichen Workertransport.

Die direkte Voreinstellung verwendet `gpt-6-luna`, `gpt-6.1-terra` und `gpt-6.2-astra`. Ihr Gateway muss Zugriff auf die ausgewählten Modelle haben. Überschreiben Sie jede Ebene mit `models: { routine: 'your-model-id' }` mit einer ID ohne das `openai/`-Präfix. Für benutzerdefinierte Anfragestellen verwenden Sie den [Bildschirmbeispiel](../screen.md#use-a-custom-request-and-propose-screen-actions). Die standardmäßigen Ausgabegrenzen sind 1.200 Token für Routine und 2.400 für die anderen Ebenen. Überschreiben Sie `maxOutputTokens` oder liefern Sie bei Bedarf pro Modell `settings`.

Die restaurant-app überschreitet eine absolute frist und löst den privaten tool-kontext nach Überprüfung der mitgliedschaft. Der Kern übernimmt JSON, Streaming und Checkpoint-Lieferung. Die App wählt das akzeptierte HTTP-Format aus und bildet Anwendungsfehler ab. Eine einzige monatliche Reservierung umfasst die Klassifizierung, Wiederholung, Überprüfung und jede zusammenfassende Aktualisierung.

## Handler mit Hono verwenden

Kopieren Sie in einem vorhandenen Hono Worker [worker.mjs](../../../examples/typescript/worker.mjs) neben Ihrem Einstiegspunkt. Installieren Sie Core und `zod@^4.5.4` und konfigurieren Sie die direkte Bindung oben. Registrieren Sie diese Route nach Ihrer Authentifizierung Middleware. Die Middleware muss `readStock` auf eine Funktion einstellen, die auf den aktuellen Benutzer und Shop ausgerichtet ist. Lassen Sie den Request Body für den Handler ungelesen.

```js
import { answerStock } from './worker.mjs';

app.post('/stock', (c) => answerStock(c.env, c.req.raw, c.get('readStock')));
```

Senden Sie einen JSON POST mit `{"message":"How many red bottles?"}` und lesen Sie `data.message` über den Erfolg. Die Live-Route verwendet Workers AI. Um den Handler offline von der Repository-Root nach `npm ci` zu überprüfen, führen Sie `node --test sdk/typescript/core/test/worker.test.mjs` aus. Der Test liefert eine gefälschte Bindung und prüft, ob ungültige Aufruf-IDs das Lesen von Inventar verhindern.

## Alternative mit HTTP-Zugangsdaten

Dieser Worker verwendet seine KI-Bindung für [JEW](https://developers.cloudflare.com/ai/models/typesafe/jev-1.14.0/) und den [Workers AI Chat Completions Endpunkt](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) zur Generierung von Antworten. Der AI SDK-Anbieter übernimmt das Übertragungsformat. Dieser Pfad verwendet sowohl verbindliche als auch HTTP-Anmeldeinformationen. [Die Restaurant App](#direct-binding) verwendet die Bindung für beide.

## Worker einrichten

Installieren Sie Core und die Hostabhängigkeiten.

```sh
npm install @agent-inside/core 'ai@^6.0.191' 'zod@^4.5.4' @ai-sdk/openai-compatible@2.0.96
```

Fügen Sie die Bindung zu Ihrem Worker's `wrangler.toml` hinzu:

```toml
[ai]
binding = "AI"
```

Setzen Sie `ACCOUNT_ID` und `GATEWAY_ID` in der Worker-Umgebung. Konfigurieren Sie `AI_TOKEN` als Worker Secret mit Workers AI-Zugriff. Aktivieren Sie Jev im Gateway und wählen Sie drei verfügbare Tool-Calling-Modell-IDs in `ROUTINE_MODEL`, `REASONING_MODEL` und `ADVANCED_MODEL` aus. [Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) unterstützt beispielsweise Funktionsaufrufe.

## Anwendungscode

Rufen Sie `ask` in einem authentifizierten Handler mit Ihren autorisierten Tools, dauerhaftem Speicher und einer vertrauenswürdigen Sitzung an. Behalten Sie das zurückgegebene `threadId` in dieser Sitzung nach einem erfolgreichen Turn.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { workersJev } from '@agent-inside/core/cloudflare';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export function ask(env, question, storage, session, tools) {
  const chat = createOpenAICompatible({
    name: 'workers-ai',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/ai/v1`,
    apiKey: env.AI_TOKEN,
  });
  const agent = createAgent({
    model: aiSdk({ model: chat, jev: workersJev(env.AI, env.GATEWAY_ID) }, {
      routine: env.ROUTINE_MODEL,
      reasoning: env.REASONING_MODEL,
      advanced: env.ADVANCED_MODEL,
    }),
    tools,
    storage,
  });
  return agent.run(question, { scope: [session.tenantId, session.userId], threadId: session.threadId });
}
```

Der Bindungshelfer ruft `typesafe/jev-1.14.0` auf und normalisiert die Nutzung. Es deaktiviert Gateway-Logs und Caching für diese Entscheidungen und legt eine Timeout-Anforderung von 1.800 ms fest. Eine nicht verfügbare Klassifikation wählt Argumentation. Eine nicht verfügbare Überprüfung kann eine Aktion oder Antwort nicht genehmigen. Die Laufzeit liest zuerst die Antwortkosten. Wenn es abwesend ist, wartet es bis zu 150 ms auf ein passendes Gateway-Log, wenn die Antwort eine Log-ID enthält und die Bindung die Suche unterstützt. Es ermöglicht niemals Protokollierung. Wenn kein Betrag verfügbar ist, kann der optionale [Sätze](../usage.md#usage-and-cost) Schätzungen für Jev und jedes Antwortmodell liefern. Ohne vollständige Aufschlüsselung ist `usage.cost` `null`.
