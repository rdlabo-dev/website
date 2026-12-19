---
title: "OpenAI-kompatible Chat Completions"
sourceRevision: b4c31278096f8ddb35c85584f9f3395984f700781ad51bf79b2e1a906a30d0bc
---

Verwenden Sie weiterhin `tools` aus der [Abfrage freier Tische](../README.md#ask-about-a-table) und richten Sie die Modellverbindung für Ihren Endpunkt ein.

Verbinden Sie ein Textmodell, das Funktionsaufrufe, erzwungene Funktionsauswahl und parallele Aufrufsteuerungen unterstützt. Liefern Sie einen vertrauenswürdigen API-Root einschließlich seiner Version. Der Adapter fügt `/chat/completions` hinzu. Verwenden Sie HTTPS für Remotedienste. Dieses Beispiel sendet bezahlte Anfragen, wenn Sie es ausführen.

```ts
import { createAgent } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';

const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  model: process.env.OPENROUTER_MODEL!,
});
const agent = createAgent({ model, tools });
const result = await agent.run('A table for four tonight?');
console.log(result.finishReason, result.text, result.usage.totalTokens);
```

Der TypeScript-Adapter verwendet fetch und den bestehenden direkten Anbietervertrag. Es erfordert keinen AI SDK oder OpenRouter Client.

- Alle Generations-Ebenen verwenden das konfigurierte Modell. Reviews verwenden separate Requests für denselben Endpunkt. Das optionale `reviewer`-Modell übernimmt auch TypeScript-Routingentscheidungen. Sie erhält die für jede Entscheidung erforderlichen Beweise.
- TypeScript verwendet Terminalfunktionen für endgültige Antworten. Die Agent Runtime übernimmt den Versand und die Autorisierung. Ein Reviewer-Urteil kann ein Schreiben nicht genehmigen.
- Anfragen sind nicht-streaming. TypeScript leitet das Abbruchsignal weiter und verwendet `max_completion_tokens`, wenn eine Ausgabegrenze konfiguriert ist. Der Endpunkt muss dieses Feld unterstützen, um den Grenzwert durchzusetzen.
- Die Nutzung umfasst die Generierung und Überprüfung. Fehlende Zählungen oder Preise können Gesamtsummen unbekannt lassen. Dieser Adapter lädt keinen Preiskatalog herunter.
- Halten Sie den Scheck für den Agent Finish Grund. Eine individuelle Modellantwort mit `finish_reason: "tool_calls"` ist ein Zwischenschritt.

## Prüfer auswählen

Wählen Sie Modelle an der Verbindung. Prüfendpunkte können Frage, Gespräch und Nachweise erhalten. Verwenden Sie nur dafür autorisierte Endpunkte.

### Unabhängige Prüfer migrieren

Um nur Prüfungen an eine zweite direkte Voreinstellung zu senden, kombinieren Sie die Verbindungen vor dem Aufruf von `createAgent`. Lassen Sie die Klassifizierung auf der Hauptverbindung.

```js
const main = primary(primary.models);
const judge = secondary(secondary.models);
const model = {
  ...main,
  models: primary.models,
  jev: input => input.questions.review ? judge.jev(input) : main.jev(input),
};
const agent = createAgent({ model, tools });
```

Um eine Klassifizierung zu erfordern, übergeben Sie `decide` an `defineProvider` oder liefern Sie eine direkte `{ models, jev, transport }`-Verbindung. Das Verbreiten einer integrierten Verbindung und das Einwickeln oder Ersetzen des `jev` behält die integrierte Routing-Richtlinie bei. Wenn Sie zuvor `jev` auf diese Weise ersetzt haben, um die Klassifizierung zu erzwingen, registrieren Sie es stattdessen als `decide`.

Review läuft immer noch unabhängig. Ein fehlendes Urteil wird nie zur Akzeptanz.

Für die serverseitige Diagnose prüfen Sie `result.usage.calls` nach Stufe. Ein Fehler kann `failure` und `retryAfterMs` umfassen. Eine Verzögerung ist informativ und erlaubt nicht, eine ganze Runde zu wiederholen. Überprüfen Sie den Terminalstatus, bevor Sie eine Antwort anzeigen.
