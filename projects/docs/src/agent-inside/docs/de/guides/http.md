---
title: "Chat über HTTP"
sourceRevision: 82b41ecaf226aa7b51235e87c88ae7a98c484900bbe1091498ab70a561702a74
---

Eine authentifizierte POST-Route verarbeitet neue Fragen, Rückfragen, Entscheidungen und Anfragen zur Wiederherstellung verlorener Antworten. Konfigurieren Sie in [TypeScript](../typescript/approval.md#thread-storage) oder [Python](../python/approval.md#thread-storage) einen Thread-Speicher, um ein Gespräch über mehrere Anfragen hinweg fortzusetzen.

Die App authentifiziert den Aufrufer, übernimmt den CSRF-Schutz und autorisiert den Zugriff auf jeden Thread vor dem Laden. Erstellen Sie `context` auf dem Server.

## TypeScript

Geben Sie aus einer authentifizierten Route eine Fetch-Antwort zurück. Verwenden Sie etwa in Hono den von Ihrer Middleware bereitgestellten Kontext.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context'), storage: c.get('storage') }))
```

Bei JSON-Antworten kann eine abgebrochene Fetch-Anfrage vor oder während der Weiterleitung mit dem im Signal angegebenen Grund abgelehnt werden. Stellen Sie eine ausstehende Aktion wieder her, bevor Sie einen Schreibvorgang erneut versuchen.

Auf Workers wählt die Paketbedingung `workerd` einen statischen Wasm-Import. Aktivieren Sie bei manueller Bündelung diese Bedingung und binden Sie die importierte `.wasm`-Datei als kompiliertes Modul ein.

## Python

Übergeben Sie in einer authentifizierten ASGI-HTTP-Route die Anfrage und den Aufruferkontext an den Agenten.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

## Anfragen

Setzen Sie `Content-Type: application/json`. Senden Sie höchstens 64 KiB JSON in UTF-8. Verwenden Sie nur die folgenden Felder und senden Sie IDs unverändert zurück. Beide SDKs entfernen Randabstände wie JavaScripts `String.trim()` und lehnen leere Fragen ab.

| Anfrage | JSON-Anfragekörper |
| --- | --- |
| Fragen | `{ "question": "A table for four?" }` |
| Fortsetzen | `{ "threadId": "...", "question": "How about six?" }` |
| Wiederherstellen | `{ "threadId": "...", "restore": true }` |
| Genehmigen | `{ "actionId": "...", "action": "approve" }` |
| Ablehnen | `{ "actionId": "...", "action": "reject" }` |

Verwenden Sie die ID des angezeigten Angebots als `actionId`. Setzen Sie `action` nach ausdrücklicher Auswahl auf `"approve"` oder `"reject"`. Clients können weder Kontext noch Ausgabenlimits vorgeben.

## Antworten

Ein erfolgreicher Lesezugriff ohne Speicher liefert `status` und die Antwort in `output`.

```json
{"status":"completed","output":"19:00"}
```

Mit Speicher liefert `handle` nach dem Speichern des Threads auch bei Lesezugriffen `threadId` zurück. Senden Sie diese UUID bei Folgefragen mit. Endet der erste Durchgang vor dem Speichern, lassen Sie die ID beim nächsten Versuch weg.

Stellen Sie bei einem Agenten mit Aktionen über `restore` und dieselbe UUID ein Angebot oder einen Beleg wieder her. Ein reiner Leseagent lehnt die Wiederherstellung mit `thread_conflict` ab. Ist `threadId` keine UUID, folgt HTTP 400 vor dem Streaming.

### Warten auf Freigabe

Steht `status` auf `pending`, zeigen Sie Zusammenfassung, Änderungen, etwaige Warnungen und Ablaufzeit an. Bewahren Sie die angezeigte `actionId` für die Entscheidung auf. Das folgende [ASGI-Beispiel](../../test/app_http.py) verwendet verkürzte IDs.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Seats?",
  "changes": { "guests": 4 },
  "warnings": ["Non-refundable"],
  "expiresAt": 1797927492855
}
```

### Nach der Freigabe

Nur `executed` bestätigt den Schreibvorgang. Eine Ablehnung liefert `rejected`, ein nachweislich ausgebliebener Schreibvorgang `not_executed`. Die Wiederherstellung eines gültigen Threads ohne aktuelle Aktion liefert den JSON-Wert `null`. Prüfen Sie bei `outcome_unknown` vor einem neuen Versuch den ursprünglichen Beleg. JSON und SSE enthalten `actionId` bei offenen Angeboten und wiederhergestellten Belegen. Vergleichen Sie den Wert bei Antwortverlust mit der gesendeten ID.

```json
{
  "status": "executed",
  "output": "Reserved 4",
  "threadId": "..."
}
```

## HTTP-Statuscodes

Unterscheiden Sie bei HTTP 200 anhand von `status` zwischen Antworten, Angeboten und Belegen. Die Anfrageprüfung erfolgt vor dem Streaming.

| Status | Bedeutung | Gilt für |
| --- | --- | --- |
| 400 | Ungültiges JSON oder ungültige Nachrichtenfelder, etwa eine leere Frage | JSON und SSE |
| 405 | Andere Methode als POST | JSON und SSE |
| 406 | `Accept` lässt weder JSON noch SSE zu | JSON und SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Nachrichteninhalt überschreitet 64 KiB | JSON und SSE |
| 415 | Nicht unterstützter `Content-Type` | JSON und SSE |
| 422 | `limit` oder `max_steps` | JSON |
| 500 | Durchgang oder Versand fehlgeschlagen | JSON |

Passen Sie bei 422 vor einem neuen Versuch Anfrage oder Budget an. Die Runde hat eine Verarbeitungsgrenze erreicht. Auf die Rücksetzung eines Ratenlimits zu warten hilft hier nicht. Bei einem Anfragekörper über 64 KiB folgt weiterhin 413 vor Rundenbeginn.

Eine [abgebrochene Runde](recovery.md#stopped-turns) liefert ein JSON-Objekt, etwa `{"error":"thread_conflict"}`, `{"error":"limit","limitReason":"token_budget"}`, `{"error":"max_steps"}` oder `{"error":"error"}`. Bei `limit` kann `limitReason` den Wert `request_size` oder `token_budget` haben oder fehlen. Eine 500-Antwort enthält keine internen Details. Anfragefehler wie 400 und 413 haben einen leeren Antwortkörper.

## Streaming

Senden Sie `Accept: text/event-stream` für Fortschrittsmeldungen und eine abschließende Antwort. Der Handler berücksichtigt die Gewichtungen in `Accept` und verwendet standardmäßig JSON. Ein einfacher Austausch kann so aussehen.

```text
event: progress
data: "generate"

event: result
data: {"status":"completed","output":"19:00"}
```

Nach Streamingbeginn bleibt der HTTP-Status bei 200. Behandeln Sie beide Abschlussereignisse. Bei Erfolg enthält `result` dasselbe JSON wie oben. Ein Ereignis vom Typ `error` enthält dasselbe Fehlerobjekt wie die JSON-Antwort einschließlich des Begrenzungsgrunds, sofern verfügbar.

Bei einem Verbindungsabbruch wartet der Client nicht weiter. Bei Fetch und ASGI verhindert ein Abbruch vor dem Versand des Auftrags den Schreibvorgang. Nach Ausführungsbeginn arbeitet der Server weiter, bis der Beleg gespeichert ist. Wird der Prozess beendet oder fällt der Speicher aus, kann das Ergebnis dennoch ungewiss bleiben. [Stellen Sie einen Schreibvorgang mit ungewissem Ergebnis wieder her](recovery.md), bevor Sie eine weitere Änderung anbieten.

## Grenzen

Vor dem Hinzufügen von Anhängen begrenzt die Laufzeit Fragen auf 16 KiB und serialisierte Modellanfragen auf 64 KiB. Begrenzen Sie Anhänge im Host. Einzelheiten zu Grenzen und Tokenzahlen finden Sie im [Durchgangsprotokoll](context.md#limits).

Der Host kann `tokenBudget` oder `token_budget` pro Anfrage setzen. Jede Generierung und Prüfung zählt. Bei festgelegtem Budget entfällt die nächste Modellanfrage, wenn das Budget erschöpft ist oder der Anbieter keine, negative, gebrochene oder nicht sicher darstellbare Tokenzahlen meldet. Eine einzelne Antwort kann das Restbudget überschreiten.
