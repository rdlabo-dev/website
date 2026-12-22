---
title: "HTTP"
sourceRevision: bc950d3d0e9db92380f61fb0f3212a8988eb9b5d3f18b35e9f662303d09dd04c
---

Verwenden Sie eine einzige authentifizierte POST-Route. Geben Sie in TypeScript `agent.handle(request, { context })` zurück. Warten Sie in Python innerhalb einer ASGI-HTTP-Route mit await auf `agent.handle(scope, receive, send, context=context)`. Prüfen Sie vor dem Laden jedes Threads im abgegrenzten Speicher, ob der aktuelle Eigentümer zugriffsberechtigt ist. Der Host übernimmt Authentifizierung und CSRF-Schutz. Zum erneuten Öffnen über Anfragen hinweg ist Speicher erforderlich.

## TypeScript

Binden Sie bei einer Hono-App auf Workers den Agenten in der authentifizierten Route ein. Verwenden Sie `app.post('/chat', c => agent.handle(c.req.raw))`. Die Paketbedingung `workerd` wählt einen statischen Wasm-Import. Aktivieren Sie bei manueller Bündelung diese Bedingung und binden Sie die importierte `.wasm`-Datei als kompiliertes Modul ein.

## Python

Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

## Anfragen

Senden Sie bis zu 64 KiB JSON in UTF-8. Größere Anfragekörper führen zu 413. Ungültige Nachrichten führen vor Beginn des Streamings zu 400. Verwenden Sie nur die unten aufgeführten Felder und senden Sie UUIDs unverändert zurück. Beide SDKs entfernen wie `String.trim()` in JavaScript Leerraum an den Rändern und lehnen leere Fragen ab.

| Anfrage | JSON-Anfragekörper |
| --- | --- |
| Fragen | `{ "question": "A table for four?" }` |
| Fortsetzen | `{ "threadId": "...", "question": "How about six?" }` |
| Wiederherstellen | `{ "threadId": "...", "restore": true }` |
| Entscheiden | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Verwenden Sie den zurückgegebenen Wert `threadId`. Endet die erste Anfrage vor dem Speichern, versuchen Sie es erneut ohne ID. JSON und SSE liefern die Aktions-ID nur bei einer offenen Unterbrechung auf oberster Ebene. Binden Sie die Entscheidung an das angezeigte Angebot. Clients können weder Kontext noch Ausgabenlimits vorgeben.

## Streaming

Fordern Sie `text/event-stream` für Fortschrittsmeldungen mit anschließendem Ergebnis an. Der Handler berücksichtigt die Gewichtungen in `Accept`, verwendet standardmäßig JSON und liefert vor der Agentenausführung 406, wenn keines der Formate akzeptiert wird. Bei Verbindungsabbruch endet das Warten auf die Antwort. Bei Fetch verhindert ein Abbruch vor der Übergabe an den Dienst den Schreibzugriff. Nach Ausführungsbeginn zeichnet der Server den Beleg trotzdem auf. Ist das Ergebnis eines Schreibvorgangs ungewiss, führen Sie stets die Wiederherstellung durch, bevor Sie eine weitere Änderung anbieten.

## Grenzen

Rust begrenzt Fragen auf 16 KiB und serialisierte Modellanfragen vor dem Hinzufügen von Anhängen auf 64 KiB. Begrenzen Sie Anhänge im Host. Siehe [Modelle](../README.md#models-and-structured-output).

Der Host kann pro Anfrage `tokenBudget` oder `token_budget` setzen. Liefert der Anbieter Verbrauchsdaten, meldet das SDK `totalTokens` oder `total_tokens`. Jede Generierung und Prüfung zählt. Ein konfiguriertes Budget verhindert die nächste Modellanfrage, wenn es erschöpft ist oder Tokenzahlen fehlen, negativ, nicht ganzzahlig oder außerhalb des sicheren Ganzzahlbereichs sind. Eine einzelne Antwort kann das restliche Kontingent überschreiten.
