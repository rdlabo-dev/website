---
title: "Chat über HTTP"
sourceRevision: 1d29d093f5a4c648c1846a2acbb6c91990e162ada15a698c81412e6a83a5e960
---

Eine authentifizierte POST-Route verarbeitet neue Fragen, Rückfragen, Entscheidungen und Anfragen zur Wiederherstellung verlorener Antworten. Konfigurieren Sie in [TypeScript](../typescript/approval.md#thread-storage) oder [Python](../python/approval.md#thread-storage) einen Thread-Speicher, um ein Gespräch über mehrere Anfragen hinweg fortzusetzen.

Die App authentifiziert den Aufrufer, übernimmt den CSRF-Schutz und autorisiert den Zugriff auf jeden Thread vor dem Laden. Erstellen Sie `context` auf dem Server.

## TypeScript

Geben Sie aus einer authentifizierten Route eine Fetch-Antwort zurück. Verwenden Sie etwa in Hono den von Ihrer Middleware bereitgestellten Kontext.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

Bei JSON-Antworten kann eine abgebrochene Fetch-Anfrage vor oder während der Weiterleitung mit dem im Signal angegebenen Grund abgelehnt werden. Stellen Sie eine ausstehende Aktion wieder her, bevor Sie einen Schreibvorgang erneut versuchen.

Auf Workers wählt die Paketbedingung `workerd` einen statischen Wasm-Import. Aktivieren Sie bei manueller Bündelung diese Bedingung und binden Sie die importierte `.wasm`-Datei als kompiliertes Modul ein.

## Python

Übergeben Sie in einer authentifizierten ASGI-HTTP-Route die Anfrage und den Aufruferkontext an den Agenten.

```python
await agent.handle(scope, receive, send, context=context)
```

Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

## Anfragen

Setzen Sie `Content-Type: application/json`. Senden Sie höchstens 64 KiB JSON in UTF-8. Verwenden Sie nur die unten gezeigten Felder und geben Sie UUIDs unverändert zurück. Beide SDKs entfernen wie `String.trim()` in JavaScript Leerraum am Anfang und Ende von Fragen und lehnen leere Fragen ab.

| Anfrage | JSON-Anfragekörper |
| --- | --- |
| Fragen | `{ "question": "A table for four?" }` |
| Fortsetzen | `{ "threadId": "...", "question": "How about six?" }` |
| Wiederherstellen | `{ "threadId": "...", "restore": true }` |
| Entscheiden | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Binden Sie jede Entscheidung an das angezeigte Angebot. Clients können weder Kontext noch Ausgabenlimits vorgeben.

## Antworten

Eine Abfrage ohne Speicher kann nur die Antwort und den Abschlussgrund zurückgeben.

```json
{"finishReason":"completed","text":"19:00"}
```

Bei konfiguriertem Speicher liefert `handle` nach dem Speichern des Threads `threadId`, selbst bei Abfragen. Senden Sie diese ID bei Folgefragen mit. Endet die erste Runde vor dem Speichern, lassen Sie die ID beim erneuten Versuch weg.

### Warten auf Freigabe

Zeigen Sie `interrupt` vollständig an und behalten Sie `actionId` der obersten Ebene für die Entscheidung. Das folgende [ASGI-Beispiel](../../test/app_http.py) verwendet gekürzte IDs.

```json
{
  "finishReason": "interrupted",
  "text": null,
  "threadId": "...",
  "totalTokens": 8,
  "actionId": "...",
  "interrupt": {
    "summary": "Seats?",
    "changes": { "guests": 4 },
    "expiresAt": 1797927492855
  }
}
```

### Nach der Freigabe

`actionStatus` bestätigt, ob der Schreibzugriff erfolgreich war. JSON und SSE enthalten `actionId` nur bei ausstehender Entscheidung.

```json
{
  "finishReason": "completed",
  "text": "Reserved 4",
  "threadId": "...",
  "totalTokens": 0,
  "actionStatus": "completed"
}
```

## HTTP-Statuscodes

Prüfen Sie `finishReason` auch bei HTTP 200. Eine Runde kann auf Freigabe warten oder mit einem Fehler enden. Die Anfrage wird vor Beginn des Streamings geprüft.

| Status | Bedeutung | Gilt für |
| --- | --- | --- |
| 400 | Ungültiges JSON oder ungültige Nachrichtenfelder, etwa eine leere Frage | JSON und SSE |
| 405 | Andere Methode als POST | JSON und SSE |
| 406 | `Accept` lässt weder JSON noch SSE zu | JSON und SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Nachrichteninhalt überschreitet 64 KiB | JSON und SSE |
| 415 | Nicht unterstützter `Content-Type` | JSON und SSE |
| 429 | Laufzeitlimit (`limit`) | JSON |
| 500 | Nicht abgefangener Fehler bei der Weiterleitung | JSON |

Nur 409 und 429 in dieser Tabelle enthalten einen JSON-Antwortkörper. Bei den anderen aufgeführten Fehlern ist der Antwortkörper leer.

## Streaming

Senden Sie `Accept: text/event-stream` für Fortschrittsmeldungen und eine abschließende Antwort. Der Handler berücksichtigt die Gewichtungen in `Accept` und verwendet standardmäßig JSON. Ein einfacher Austausch kann so aussehen.

```text
event: progress
data: "generate"

event: result
data: {"finishReason":"completed","text":"19:00"}
```

Nach Beginn des Streamings bleibt der Status 200. Lesen Sie `finishReason` im Ereignis `result` aus, um `thread_conflict` oder `limit` zu erkennen. Bei einem nicht abgefangenen Fehler in der Weiterleitung wird `error` mit `{"finishReason":"error"}` statt `result` ausgegeben.

Bei einem Verbindungsabbruch wartet der Client nicht weiter. Bei Fetch und ASGI verhindert ein Abbruch vor dem Versand des Auftrags den Schreibvorgang. Nach Ausführungsbeginn arbeitet der Server weiter, bis der Beleg gespeichert ist. Wird der Prozess beendet oder fällt der Speicher aus, kann das Ergebnis dennoch ungewiss bleiben. [Stellen Sie einen Schreibvorgang mit ungewissem Ergebnis wieder her](recovery.md), bevor Sie eine weitere Änderung anbieten.

## Grenzen

Die Laufzeit begrenzt Fragen auf 16 KiB und serialisierte Modellanfragen vor dem Hinzufügen von Anhängen auf 64 KiB. Begrenzen Sie Anhänge im Host. Siehe [Anfragekontext](context.md#limits).

Der Host kann pro Anfrage `tokenBudget` oder `token_budget` festlegen. In beiden Sprachen enthalten HTTP-Antworten bei verfügbaren Verbrauchsdaten `totalTokens`. Jede Generierung und jede Prüfung zählt. Ein konfiguriertes Budget verhindert die nächste Modellanfrage, wenn es erschöpft ist oder der Anbieter fehlende, negative, nicht ganzzahlige oder außerhalb des sicheren Ganzzahlbereichs liegende Tokenzahlen meldet. Eine einzelne Antwort kann das Restbudget überschreiten.
