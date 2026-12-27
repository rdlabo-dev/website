---
title: "HTTP-Protokoll"
sourceRevision: 520982d557695a58599fcd3fb6e6dabf2f8ada037c6c2c3d1cb023d9d07a7038
---

[Route einrichten](../examples/http.md)

## Anfragen

Setzen Sie `Content-Type: application/json`. Senden Sie höchstens 64 KiB JSON in UTF-8. Verwenden Sie nur die folgenden Felder und senden Sie IDs unverändert zurück. Beide SDKs entfernen wie `String.trim()` in JavaScript führende und nachgestellte Leerzeichen und lehnen leere Fragen ab.

| Anfrage | JSON-Anfragekörper |
| --- | --- |
| Frage | `{ "question": "Do you have a table for four?" }` |
| Erste Frage mit einer vom Aufrufer erzeugten UUID | `{ "question": "Do you have a table for four?", "newThreadId": "00000000-0000-4000-8000-000000000001" }` |
| Folgefrage | `{ "threadId": "...", "question": "What about six?" }` |
| Wiederherstellung | `{ "threadId": "...", "restore": true }` |
| Genehmigen | `{ "actionId": "...", "action": "approve" }` |
| Ablehnen | `{ "actionId": "...", "action": "reject" }` |

Verwenden Sie die ID des angezeigten Vorschlags als `actionId`. Setzen Sie `action` nach einer ausdrücklichen Entscheidung auf `"approve"` oder `"reject"`. Clients können weder Kontext noch Ausgabenlimits vorgeben.

Um eine verlorene erste Antwort über JSON oder SSE wiederherstellen zu können, speichern Sie eine neue UUID dauerhaft, bevor Sie die Frage mit `newThreadId` senden. Dafür muss der Speicher auf den jeweiligen Zugriffsbereich beschränkt sein. Nur eine Frage darf dieses Feld enthalten. Wenn Sie es mit `threadId` kombinieren oder eine ungültige UUID senden, erhalten Sie vor Beginn des Streams HTTP 400.

Geht die Antwort verloren, senden Sie `{ "threadId": "...", "restore": true }` mit dieser UUID. Prüfen Sie die gespeicherte Frage und alle zugehörigen Belege. Ein erneuter Erstellungsversuch mit derselben gespeicherten ID führt zu HTTP 409 oder zum SSE-Fehler `thread_conflict`. Solange die erste Anfrage noch läuft, kann auch eine Abfrage einen Konflikt auslösen. Prüfen Sie vor einem erneuten Versuch, ob bereits Daten geschrieben wurden.

## Antworten

Ein erfolgreicher Lesezugriff ohne Speicher liefert `status` und die Antwort in `output`.

```json
{"status":"completed","output":"19:00"}
```

Bei aktiviertem Speicher gibt `handle` auch bei Lesezugriffen `threadId` zurück, sobald der Thread gespeichert ist. Senden Sie diese UUID bei Folgefragen mit.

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

Nur bei der Wiederherstellung ist `history` enthalten. Lesen Sie vor dem Anzeigen der Nachrichten, [was erhalten bleibt](context.md#conversation-history). Eine wiederhergestellte Ausgabe kann bereits als letzte Assistentennachricht erscheinen. Überschreitet das letzte Frage-Antwort-Paar das Verlaufslimit, ist `history` leer und `output` enthält weiterhin die vollständige Antwort. HTTP liefert strukturierte Antworten als JSON-Text.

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

Ohne aktuelles Ergebnis liefert die Wiederherstellung den gespeicherten Verlauf mit `status: null`. Rufen Sie bei `outcome_unknown` die Aktions-ID über die Wiederherstellungsmethode des SDK auf dem Host ab und prüfen Sie vor einem erneuten Versuch den ursprünglichen Beleg. HTTP und SSE lassen die ID bei diesem Status weg. Bei offenen Vorschlägen und wiederhergestellten Belegen enthalten JSON und SSE die `actionId`. Vergleichen Sie diese bei der Wiederherstellung einer verlorenen Antwort mit der übermittelten ID.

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
data: {"stage":"generate"}

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

Jedes `progress`-Ereignis enthält ein JSON-Objekt. Lesen Sie dessen Feld `stage`, um den aktuellen Schritt zu ermitteln. Mögliche Werte sind `compress` (wenn das SDK [frühere Runden zusammenfasst](context.md#long-conversations)), `generate`, `tool` (während das Modell einen Toolaufruf auswählt oder zusammenstellt), `read` und `preview`. Bei `tool`, `read` und `preview` kann das Objekt auch die Beschreibung des autorisierten Tools enthalten, etwa `{"stage":"tool","description":"List open tables"}`.

Das SDK streamt `text`-Blöcke nur in Runden mit reinem Lesezugriff oder ohne Tools, sofern kein strukturiertes `output`-Schema vorliegt. HTTP-Anfragen lassen keine Felder für Anhänge zu. Die direkte Streaming-API des SDK puffert Antworten bei Anfragen mit Anhängen, da ein Anbieter nicht unterstützte Dateien unter Umständen erst am Ende ablehnt. Gibt das Modell vor einem Toolaufruf einleitenden Text aus oder stoppt es vorzeitig, sendet der Handler `event: reset` (`data: null`). So kann der Client den Entwurf vor der Phase `tool` oder dem Abschlussereignis löschen. In Runden mit autorisierten Aktionen wird der Antworttext gepuffert und mit `event: result` übermittelt.

Ab Streamingbeginn bleibt der HTTP-Status 200. Behandeln Sie beide Abschlussereignisse. Ein erfolgreiches `result` enthält dasselbe JSON wie oben und hat immer Vorrang vor früheren `text`-Fragmenten. Ein Ereignis vom Typ `error` enthält dasselbe Fehlerobjekt wie die JSON-Antwort, einschließlich des Grundes für die Begrenzung, falls verfügbar.

Bei einem Verbindungsabbruch wartet der Client nicht mehr. In Fetch und ASGI kann ein Abbruch vor Ausführung einen Schreibzugriff verhindern. Nach Ausführungsbeginn fährt der Server bis zum Speichern des Belegs fort. Nach einem Prozessabsturz oder Speicherfehler kann das Ergebnis ungewiss sein. [Prüfen Sie das Ergebnis des ursprünglichen Schreibvorgangs](errors.md#when-the-outcome-is-unknown), bevor Sie eine weitere Änderung vorschlagen.

## Grenzen

Die Laufzeit begrenzt Fragen auf 16 KiB und serialisierte Modellanfragen vor Anhängen auf 64 KiB. Der Host setzt die Grenzen für Anhänge. Details zu Grenzen und Tokenzahlen finden Sie im [Rundenprotokoll](context.md#limits).

Für jede Frage gilt die vom Host beim Erstellen des Agenten festgelegte Schrittgrenze ([TypeScript](../typescript/agent.md#limit-steps-per-question), [Python](../python/agent.md#limit-steps-per-question)). Der Standardwert beträgt fünf Schritte. Sendet ein Client `limits` oder `maxSteps` im Anfragetext, erhält er HTTP 400.

Der Host kann `tokenBudget` oder `token_budget` pro Anfrage setzen. Jede Modellanfrage zählt. Ist das Budget erschöpft oder meldet der Anbieter fehlende, negative, nicht ganzzahlige oder nicht sicher darstellbare Tokenzahlen, verhindert das konfigurierte Budget die nächste Modellanfrage. Eine einzelne Antwort kann das verbleibende Budget überschreiten.
