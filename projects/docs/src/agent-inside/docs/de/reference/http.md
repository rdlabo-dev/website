---
title: "HTTP-Protokoll"
sourceRevision: 1b5788fc64213af223ee8d2461b233eae3f64e66a2707ebe61a22208a1b35222
---

[Route einrichten](../examples/http.md)

## Anfragen

Setzen Sie `Content-Type: application/json`. Senden Sie höchstens 64 KiB JSON in UTF-8. Verwenden Sie nur die folgenden Felder und senden Sie IDs unverändert zurück. Beide SDKs entfernen wie `String.trim()` in JavaScript führende und nachgestellte Leerzeichen und lehnen leere Fragen ab.

| Anfrage | JSON-Anfragekörper |
| --- | --- |
| Frage | `{ "question": "Do you have a table for four?" }` |
| Folgefrage | `{ "threadId": "...", "question": "What about six?" }` |
| Wiederherstellung | `{ "threadId": "...", "restore": true }` |
| Genehmigen | `{ "actionId": "...", "action": "approve" }` |
| Ablehnen | `{ "actionId": "...", "action": "reject" }` |

Verwenden Sie die ID des angezeigten Vorschlags als `actionId`. Setzen Sie `action` nach einer ausdrücklichen Entscheidung auf `"approve"` oder `"reject"`. Clients können weder Kontext noch Ausgabenlimits vorgeben.

## Antworten

Ein erfolgreicher Lesezugriff ohne Speicher liefert `status` und die Antwort in `output`.

```json
{"status":"completed","output":"19:00"}
```

Mit Speicher liefert `handle` nach dem Speichern des Threads auch bei Lesezugriffen `threadId` zurück. Senden Sie diese UUID bei Folgefragen mit. Endet der erste Durchgang vor dem Speichern, lassen Sie die ID beim nächsten Versuch weg.

Senden Sie `restore: true` mit derselben UUID, um ein gespeichertes Gespräch auch bei einem Agenten mit reinem Lesezugriff erneut zu öffnen. Autorisieren Sie den Gesprächszugriff vor der Speicherwahl. Der Aufrufer erhält die aufbewahrten Nutzernachrichten und Assistentenantworten sowohl in JSON als auch über SSE. Ist `threadId` keine UUID, folgt HTTP 400 vor Streamingbeginn.

```json
{
  "threadId": "00000000-0000-4000-8000-000000000001",
  "status": "completed",
  "output": "19:00",
  "history": [
    { "role": "user", "content": "What times are available?" },
    { "role": "assistant", "content": "19:00" }
  ]
}
```

Nur die Wiederherstellung enthält `history`. Prüfen Sie vor der Nachrichtenanzeige, [was gespeichert bleibt](context.md#conversation-history). Eine wiederhergestellte Ausgabe kann bereits als letzte Assistentennachricht vorliegen.

### Ausstehende Freigabe

Steht `status` auf `pending`, zeigen Sie Zusammenfassung, Änderungen, etwaige Warnungen und Ablaufzeit an. Bewahren Sie die angezeigte `actionId` für die Entscheidung auf. Das folgende [ASGI-Beispiel](../../test/app_http.py) verwendet verkürzte IDs.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Change the number of guests?",
  "changes": { "guests": 4 },
  "warnings": ["Nonrefundable"],
  "expiresAt": 1797927492855
}
```

### Nach der Freigabe

Nur `executed` bestätigt den Schreibzugriff. Lehnt der Nutzer den Vorschlag ab, lautet der Status `rejected`. Bestätigt das SDK, dass keine Änderung vorgenommen wurde, lautet der Status `not_executed`.

Ohne aktuelles Ergebnis liefert die Wiederherstellung den aufbewahrten Verlauf mit `status: null`. Prüfen Sie bei `outcome_unknown` vor einem neuen Versuch den ursprünglichen Beleg. JSON und SSE enthalten `actionId` bei offenen Vorschlägen und wiederhergestellten Belegen. Vergleichen Sie diesen Wert bei der Wiederherstellung einer verlorenen Antwort mit der übermittelten ID.

```json
{
  "status": "executed",
  "output": "Booked for four guests",
  "threadId": "..."
}
```

## HTTP-Statuscodes

Prüfen Sie bei HTTP 200 den Wert von `status`, um Antworten, Vorschläge und Belege zu unterscheiden. Die Anfrageprüfung erfolgt vor Streamingbeginn.

| Status | Bedeutung | Antwortformat |
| --- | --- | --- |
| 400 | Ungültiges JSON oder ungültige Nachrichtenfelder, einschließlich einer leeren Frage | JSON und SSE |
| 405 | Andere Methode als POST | JSON und SSE |
| 406 | `Accept` lässt weder JSON noch SSE zu | JSON und SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Nachrichteninhalt überschreitet 64 KiB | JSON und SSE |
| 415 | Nicht unterstützter `Content-Type` | JSON und SSE |
| 422 | `limit` oder `max_steps` | JSON |
| 500 | Fehler beim Start oder bei der Ausführung der Runde | JSON |

Bei einer Antwort mit 422 hat die Runde eine Verarbeitungsgrenze erreicht. Passen Sie Anfrage oder Budget vor einem neuen Versuch an. Das Zurücksetzen eines Ratenlimits abzuwarten hilft nicht. Überschreitet der Anfragekörper 64 KiB, gibt der Handler vor Rundenbeginn 413 zurück.

Eine [abgebrochene Runde](errors.md#when-a-turn-stops) liefert ein JSON-Objekt, etwa `{"error":"thread_conflict"}`, `{"error":"limit","limitReason":"token_budget"}`, `{"error":"max_steps"}` oder `{"error":"error"}`. Bei `limit` kann `limitReason` den Wert `request_size` oder `token_budget` haben oder fehlen. Eine 500-Antwort enthält keine internen Details. Anfragefehler wie 400 und 413 haben einen leeren Antwortkörper.

## Streaming

Senden Sie `Accept: text/event-stream` für Fortschrittsmeldungen, laufende Textfragmente und eine abschließende Antwort. Der Handler berücksichtigt die Gewichtungen von `Accept` und nutzt standardmäßig JSON. Ein einfacher Austausch kann so aussehen.

```text
event: progress
data: "generate"

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

Die Fortschrittsstufen sind `compress` (wenn das SDK [frühere Runden zusammenfasst](context.md#long-conversations)), `generate`, `tool` (während das Modell einen Tool-Aufruf auswählt oder zusammenstellt), `review`, `read` und `preview`. Bei `tool`, `read` und `preview` sendet `event: progress` für ein autorisiertes Tool mit Beschreibung `{"stage":"tool","description":"..."}` anstelle einer einfachen Zeichenkette.

Live-Fragmente vom Typ `text` fließen nur in Schritten ohne Antwortprüfung (reine Leserunden oder Runden ohne Tools, jeweils ohne strukturiertes `output`-Schema). HTTP-Anfragen lehnen Anhangsfelder ab. Die direkte Streaming-API des SDK puffert Antworten mit Anhängen, weil Anbieter nicht unterstützte Dateien womöglich erst am Ende ablehnen. Erzeugt das Modell vor einem Tool-Aufruf einleitenden Text oder stoppt vorzeitig, sendet der Handler `event: reset` (`data: null`), damit der Client den Entwurf vor `progress: "tool"` oder dem Abschlussereignis löscht. Runden mit autorisierten Aktionen puffern den Antworttext bis zur erfolgreichen Prüfung durch `answer.review` und liefern die geprüfte Antwort in `event: result`.

Ab Streamingbeginn bleibt der HTTP-Status 200. Behandeln Sie beide Abschlussereignisse. Ein erfolgreiches `result` enthält dasselbe JSON wie oben und hat immer Vorrang vor früheren `text`-Fragmenten. Ein Ereignis vom Typ `error` enthält dasselbe Fehlerobjekt wie die JSON-Antwort, einschließlich des Grundes für die Begrenzung, falls verfügbar.

Bei einem Verbindungsabbruch wartet der Client nicht mehr. In Fetch und ASGI kann ein Abbruch vor Ausführung einen Schreibzugriff verhindern. Nach Ausführungsbeginn fährt der Server bis zum Speichern des Belegs fort. Nach einem Prozessabsturz oder Speicherfehler kann das Ergebnis ungewiss sein. [Prüfen Sie das Ergebnis des ursprünglichen Schreibvorgangs](errors.md#when-the-outcome-is-unknown), bevor Sie eine weitere Änderung vorschlagen.

## Grenzen

Die Laufzeit begrenzt Fragen auf 16 KiB und serialisierte Modellanfragen vor Anhängen auf 64 KiB. Der Host setzt die Grenzen für Anhänge. Details zu Grenzen und Tokenzahlen finden Sie im [Rundenprotokoll](context.md#limits).

Der Host kann `tokenBudget` oder `token_budget` pro Anfrage setzen. Jede Generierung und Prüfung zählt. Bei festgelegtem Budget entfällt die nächste Modellanfrage, wenn das Budget erschöpft ist oder der Anbieter keine, negative, gebrochene oder nicht sicher darstellbare Tokenzahlen meldet. Eine einzelne Antwort kann das Restbudget überschreiten.
