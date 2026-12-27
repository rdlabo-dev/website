---
title: "Kontext und Grenzen"
sourceRevision: fd00cc0b44d7e98fe8fde9db1237eea095f61e1139a2f2d8dfdfced2461d2053
---

| Feld | Übergabe | Für Modell und Prüfer sichtbar? |
| --- | --- | --- |
| `context` | Dienste und Rechte des aktuellen Aufrufers | Nein, außer Ihr Tool gibt sie zurück |
| `timeZone` / `time_zone` | Optionale IANA-Zeitzone für lokales Datum, Uhrzeit und Wochentag | Ja, bei der Generierung und der Prüfung von Toolaufrufen |
| `ephemeral` | Öffentliche Fakten dieser Runde, etwa das gewählte Restaurant | Ja |
| `instructions` | Vertrauenswürdige Regeln wie „Preise in JPY angeben“ | Ja |

Siehe [TypeScript-Beispiel zum Teilen des Bildschirmzustands](../typescript/agent.md#give-the-model-information-from-your-app) und [Python-Beispiel zur Zugriffskontrolle](../python/tools.md#2-pass-app-data-through-context).

## Ortszeit

Damit der Agent Fragen wie „Haben Sie morgen einen Tisch frei?“ beantworten kann, legen Sie die Zeitzone des Restaurants einmal mit `createAgent({ model, timeZone: 'Asia/Tokyo' })` oder `Agent(model, time_zone="Asia/Tokyo")` fest. Lassen Sie die Option weg, wenn Sie keine Zeitangabe übermitteln möchten. Wechselt der Veranstaltungsort, übergeben Sie dieselbe Option nur für diese Frage an `run`, `stream` oder die Servermethode `handle`.

Das SDK liest die Uhr einmal pro Frage aus. Für die Generierung und die Prüfung von Toolaufrufen stehen derselbe lokale Zeitstempel, UTC-Versatz, Wochentag und dieselbe Zeitzone zur Verfügung. Das SDK lässt Ihre Bildschirmdaten unverändert und speichert die Zeitangabe nicht separat im Verlauf. Das Modell kann sie in Antworten erwähnen. Prüfen Sie Buchungsdaten und Fristen in der App, bevor Sie Änderungen verbindlich übernehmen.

Eine unbekannte Zeitzone führt bereits vor der Inferenz zu einem Fehler. Python verwendet `zoneinfo`. Installieren Sie `tzdata`, falls auf dem Host wie bei vielen Windows-Installationen die IANA-Datenbank fehlt.

## Gesprächsverlauf

Verwenden Sie denselben Speicher und dieselbe Thread-ID, um ein Gespräch in [TypeScript](../typescript/agent.md#run-the-agent), in [Python](../python/agent.md#run-the-agent) oder über [HTTP](http.md) fortzusetzen. Eine einzelne Abfrage ohne Speicher erzeugt keinen Thread.

Setzen Sie `context`, `instructions` und `ephemeral` für jede Runde, die sie benötigt. Bei HTTP-Anfragen setzen Sie sie auf dem Server beim Aufruf von `handle`. Das SDK speichert diese Felder nicht im Gesprächsverlauf. Für das Modell sichtbare Informationen können in Antworten oder vorgeschlagenen Aufrufen wieder auftauchen.

Das SDK speichert neue Nachrichten vollständig, selbst wenn die letzte Runde das Verlaufslimit überschreitet. Beginnend mit der letzten Frage und Antwort wählt `restore()` so viele vollständige Paare aus, wie in 16 KiB passen, und gibt sie chronologisch zurück. Das SDK misst das kompakte UTF-8-JSON-Array mit `role` und `content` jeder Nachricht. Kürzere Nachrichten lassen Platz für mehr Runden. Das Limit gilt nur für das Array und schließt die übrige HTTP-Antwort aus.

Bei aktiviertem Speicher legt das SDK erfolgreiche Abfragen automatisch in `Message.tools` der Assistentennachrichten ab. So kann sich eine Folgefrage etwa auf eine Buchungs-ID beziehen, die in der vorherigen Antwort fehlte. Die früheren Ein- und Ausgaben stehen bei der Generierung und der Prüfung von Toolaufrufen zur Verfügung. Dadurch kann die Zahl der Eingabetokens steigen. Diese Daten belegen weder den aktuellen Sachstand noch eine Entscheidung des Nutzers oder eine Berechtigung zum Handeln.

Der Snapshot enthält Abfragen aus höchstens vier zurückliegenden Runden. Auch Runden ohne Abfrage zählen mit. Bei identischen Abfragen bleibt nur das jüngste Vorkommen erhalten. Für Abfragedaten gilt ein eigenes Speicherlimit von 16 KiB. Beim Senden nutzen sie den verbleibenden Platz im Dialog. Das SDK kann sie weglassen, damit die Anfrage ins Limit passt. Bei Runden mit Anhängen oder `ephemeral` entfällt der Abfrageverlauf. Das SDK speichert die Abfragen einer Runde auch dann nicht, wenn eine Zahl einen Betrag von mindestens 2⁵³ hat oder die Validierung Argumente ändert oder fehlende Standardwerte ergänzt. Auch eine offene Aktion oder ein Schreibvorgang kann den Abfrageverlauf löschen. Prüfen Sie veränderliche Daten erneut und bewahren Sie benötigte Cursor in der App auf.

Den jüngsten Änderungsbeleg speichert das SDK separat. Es kann ihn auch dann behalten, wenn nach dem Entfernen der Frage noch mehr als 16 KiB Verlauf übrig sind. Offene Vorschläge speichert es ebenfalls separat.

Beschränken Sie den Speicher auf Nutzer und Ressource, auch wenn verschiedene Nutzer dieselben Tools verwenden dürfen. Nach einer Abfrage kann ein Modell irrtümlich eine erfolgreiche Änderung melden. Prüfen Sie wichtige Fakten beim Dienst.

Anhänge, Tool-Protokolle und private Werte zur Prüfung der Freigabebedingungen erscheinen im wiederhergestellten Verlauf nicht als eigene Nachrichten. Typisierte Antworten werden als Text zurückgegeben.

### Lange Gespräche

Zu Beginn der nächsten regulären Frage prüft das SDK, ob die jüngsten Nachrichten und bisherigen Notizen 16 KiB überschreiten. Kann es ältere Paare zusammenfassen und das letzte behalten, fordert es vor der Antworterzeugung Notizen vom selben Modell an. Das führt zu einem zusätzlichen Modellaufruf und dem Fortschrittsereignis `compress`. Bei Freigabe, Ablehnung, Wiederherstellung und Aufrufen mit explizitem Tokenbudget entfällt die Komprimierung.

Der nächste Speichervorgang sichert die Notizen zusammen mit der neuen Runde. Bei Abbruch während der Komprimierung bleibt die vorherige Antwort erhalten. Bei Anbieterfehlern oder ungültigen Notizen greift das SDK auf die jüngsten Originale zurück. Ein gleichzeitiger Commit löst wie üblich `thread_conflict` aus.

Die Komprimierungsanfrage enthält ältere Gesprächsabschnitte und bestehende Notizen. Das SDK versucht, etwa 8 KiB jüngster Nachrichten unverändert zu behalten. Ein einzelnes älteres Paar kann 8 KiB überschreiten. Für die serialisierte Anfrage einschließlich Anweisungen und JSON-Escaping gilt wie für andere Modellaufrufe ein Limit von 64 KiB. Überschreitet sie dieses Limit, überspringt das SDK die Komprimierung in dieser Runde.

Das SDK sendet Notizen nur während der Generierung als ungeprüfte Assistentennachrichten. Sie fassen Hintergrund, offene Ziele und Bedingungen zusammen und können länger bestehen als die Originalnachrichten. Ohne unabhängige Prüfung können sie irreführende Anweisungen wiederholen oder Vorschläge beeinflussen. Der Prüfer erhält die aufbewahrten Originale. Sind wichtige Details nur in den Notizen erhalten, muss der Agent eventuell nachfragen. Notizen belegen weder eine Einwilligung noch einen erfolgreichen Schreibzugriff. Weder die Wiederherstellung noch HTTP liefern sie im Verlauf zurück.

Während der Runde, die die Notizen erzeugt, kann der Prüfer die aufbewahrten Originale noch sehen. Nach dem Speichern dieser Runde enthalten der gespeicherte Thread und `restore()` die von den Notizen abgedeckten Nachrichten nicht mehr. Ein [SQL-Archiv](../../examples/storage/README.md#your-own-repository) kann ältere Nachrichten außerhalb dieses Fensters aufbewahren. Wenden Sie Ihre eigenen Aufbewahrungs- und Löschregeln darauf an.

## Seitennavigation

Berechnen Sie Anzahlen und Summen in der App. Definieren Sie zum Durchblättern einer Liste ein Abfragetool, das `{ items, nextCursor }` in seinem öffentlichen Ausgabeschema zurückgibt. Validieren Sie den Cursor und prüfen Sie den Zugriff auf jede Seite in der App.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Mit dem Standardlimit von fünf Schritten kann der Agent bis zu fünf Seiten lesen, wenn keine Korrekturen nötig sind. Nach dem fünften Lesezugriff erhält er eine weitere Generierung für die Antwort, bei der alle Tools deaktiviert sind. Um mehr Seiten zuzulassen, legen Sie beim Erstellen des Agenten [`limits.maxSteps`](../typescript/agent.md#limit-steps-per-question) oder [`limits["max_steps"]`](../python/agent.md#limit-steps-per-question) fest.

Auch im fünften Schritt durchläuft eine autorisierte Änderung die Prüfung und den konfigurierten Freigabeprozess. Gesammelte Nachweise können schon früher zu `limit` führen, weil der serialisierte Laufzeitbefehl vor dem Anhängen des Thread-Verlaufs in 16 KiB passen muss.

## Grenzen

Begrenzen Sie Bildschirmzustand und bisherigen Gesprächsverlauf zusammen auf 16 KiB. Die serialisierten Vorgaben einschließlich Anweisungen dürfen bis zu 64 KiB belegen. Auch die gesamte Modellanfrage einschließlich Tool-Definitionen muss vor dem Hinzufügen von Anhängen in 64 KiB passen.

Prüfen Sie bei einem [`AgentError`](errors.md#when-a-turn-stops) mit Grund `limit` das Feld `limitReason` in TypeScript oder `limit_reason` in Python. Beide SDKs protokollieren auch `limitReason` und `totalTokens`, falls verfügbar.

| Grund | Was Sie prüfen sollten |
| --- | --- |
| `request_size` | Begrenzen Sie die Frage auf 16 KiB. Die Grenze von 64 KiB gilt separat für die serialisierten Vorgaben und jede Modellanfrage. Kürzen Sie Anweisungen, Verlauf oder Tooldefinitionen. Teilen Sie große Ergebnisse in Seiten auf. Auch wenn die erste Anfrage passt, kann eine Prüfung oder die nächste Generierung das Limit überschreiten. |
| `token_budget` | Prüfen Sie Budget und Verbrauch für Generierung und Prüfung. Fehlende oder ungültige Zählwerte stoppen die Inferenz mit Budget ebenfalls. |
| Fehlt | Andere Grenzen wie die obigen für Belege und Kontext protokollieren weiterhin `limit` ohne Grund. |
