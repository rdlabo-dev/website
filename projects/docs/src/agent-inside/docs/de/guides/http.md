---
title: "HTTP"
sourceRevision: 26a7412ef317111534f65ed6901fccd50298d5f267e124f4a7e18c38f4bbbf5f
---

Eine authentifizierte POST-Route verarbeitet neue Fragen, Folgefragen, Entscheidungen und Anfragen zur Wiederherstellung verlorener Antworten. Verwenden Sie Speicher, um Threads über mehrere Anfragen hinweg erneut zu öffnen.

Die App authentifiziert den Aufrufer, übernimmt den CSRF-Schutz und autorisiert den Zugriff auf jeden Thread vor dem Laden. Erstellen Sie `context` auf dem Server.

## TypeScript

Geben Sie aus einer authentifizierten Route eine Fetch-Antwort zurück. Verwenden Sie etwa in Hono den von Ihrer Middleware bereitgestellten Kontext.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

Auf Workers wählt die Paketbedingung `workerd` einen statischen Wasm-Import. Aktivieren Sie bei manueller Bündelung diese Bedingung und binden Sie die importierte `.wasm`-Datei als kompiliertes Modul ein.

## Python

Übergeben Sie in einer authentifizierten ASGI-HTTP-Route die Anfrage und den Aufruferkontext an den Agenten.

```python
await agent.handle(scope, receive, send, context=context)
```

Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

## Anfragen

Setzen Sie `Content-Type: application/json`. Senden Sie bis zu 64 KiB JSON in UTF-8. Größere Anfragekörper führen zu 413. Ungültige Nachrichten führen vor Beginn des Streamings zu 400. Verwenden Sie nur die unten aufgeführten Felder und senden Sie UUIDs unverändert zurück. Beide SDKs entfernen wie `String.trim()` in JavaScript Leerraum an den Rändern und lehnen leere Fragen ab.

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

## Streaming

Fordern Sie `text/event-stream` für Fortschrittsereignisse mit anschließendem Ergebnis an. Der Handler berücksichtigt die Gewichtungen in `Accept` und verwendet standardmäßig JSON. Wird keines der Formate akzeptiert, liefert er vor der Agentenausführung 406.

Bei Verbindungsabbruch hört der Client auf zu warten. Bei Fetch verhindert ein Abbruch vor der Übergabe an den Dienst den Schreibzugriff. Nach Ausführungsbeginn zeichnet der Server den Beleg trotzdem auf. [Stellen Sie Schreibvorgänge mit ungewissem Ausgang wieder her](../concepts/recovery.md), bevor Sie eine weitere Änderung anbieten.

## Grenzen

Die Laufzeit begrenzt Fragen auf 16 KiB und serialisierte Modellanfragen vor dem Hinzufügen von Anhängen auf 64 KiB. Begrenzen Sie Anhänge im Host. Siehe [Anfragekontext](context.md#limits).

Der Host kann pro Anfrage `tokenBudget` oder `token_budget` setzen. Liefert der Anbieter Verbrauchsdaten, meldet das SDK `totalTokens` oder `total_tokens`. Jede Generierung und Prüfung zählt. Ein konfiguriertes Budget verhindert die nächste Modellanfrage, wenn es erschöpft ist oder Tokenzahlen fehlen, negativ, nicht ganzzahlig oder außerhalb des sicheren Ganzzahlbereichs sind. Eine einzelne Antwort kann das restliche Kontingent überschreiten.
