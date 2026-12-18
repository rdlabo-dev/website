---
title: "OpenAI-kompatible Chat Completions"
sourceRevision: b3bdca661485e17b8690414c7bad1ca9a3a928c48d53590d8b8dc65d260563a5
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

Verwenden Sie `createAgent({ model, reviewer })`, um zwei direkte Modelle zu verbinden. Jeder kann seine eigene API-Root, Modellkennung und Anmeldeinformationen verwenden. Wählen Sie nur einen vertrauenswürdigen Review-Endpunkt, der die Frage, Konversation und Beweise erhalten kann. Für den Root-Eintrag migrieren Sie `createAgent({ provider })` zu `createAgent({ model: provider })`. Der alte Schlüssel wird abgelehnt. Verwenden Sie für eine mehrstufige Verbindung `createAgent({ model, models: { routine: 'small', reasoning: 'medium', advanced: 'large' } })` mit IDs, die von dieser Verbindung deklariert werden.

Bei eingebauten Entscheidungen überspringt ein einzelnes effektives Modell die Schwierigkeitsvorhersage, wenn keine zusätzlichen Routing-Fragen vorliegen. Eine einfache Antwort erfordert jetzt zwei Anfragen, Generierung und Überprüfung. Leseauswahl, Einschränkungen, explizite Klassifizierung und Mehrmodell-Routing behalten ihre Klassifikatoren.
### Unabhängige Prüfer migrieren

Die Klassifizierung bleibt nun auf der primären Verbindung, auch wenn ein separater Prüfer diese Anfragen erhalten hat. Überprüfen Sie, ob der primäre Endpunkt die Routing-Fragen und deren Kontext erhalten kann. Ein expliziter Klassifikator läuft sogar mit einem Modell. Der `reviewer`-String auf Verbindungsebene wählt ein Modell für denselben Endpunkt zur Klassifizierung und Standardüberprüfung aus. Ein Agent-Level-`reviewer` überschreibt nur die Überprüfung, indem es seinen eigenen Endpunkt und seine Anmeldeinformationen verwendet.

Um eine Klassifizierung zu erfordern, übergeben Sie `decide` an `defineProvider` oder liefern Sie eine direkte `{ models, jev, transport }`-Verbindung. Das Verbreiten einer integrierten Verbindung und das Einwickeln oder Ersetzen des `jev` behält die integrierte Routing-Richtlinie bei. Wenn Sie zuvor `jev` auf diese Weise ersetzt haben, um die Klassifizierung zu erzwingen, registrieren Sie es stattdessen als `decide`.

Review läuft immer noch unabhängig. Ein fehlendes Urteil wird nie zur Akzeptanz.

Für die serverseitige Diagnose prüfen Sie `result.usage.calls` nach Stufe. Ein Fehler kann `failure` und `retryAfterMs` umfassen. Eine Verzögerung ist informativ und erlaubt nicht, eine ganze Runde zu wiederholen. Überprüfen Sie den Terminalstatus, bevor Sie eine Antwort anzeigen.
