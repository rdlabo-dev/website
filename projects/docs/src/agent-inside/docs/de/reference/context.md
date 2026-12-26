---
title: "Kontext und Grenzen"
sourceRevision: 3458775c6ccb8d0e4069ee5340a24693aa7e6b33545d08fb52f91ffb34c2d12d
---

| Feld | Übergabe | Für Modell und Prüfer sichtbar? |
| --- | --- | --- |
| `context` | Dienste und Rechte des aktuellen Aufrufers | Nein, außer Ihr Tool gibt sie zurück |
| `ephemeral` | Öffentliche Fakten dieser Runde, etwa das gewählte Restaurant | Ja |
| `instructions` | Vertrauenswürdige Regeln wie „Preise in JPY angeben“ | Ja |

Siehe [TypeScript-Beispiel zum Teilen des Bildschirmzustands](../typescript/agent.md#give-the-model-information-from-your-app) und [Python-Beispiel zur Zugriffskontrolle](../python/tools.md#2-pass-app-data-through-context).

## Gesprächsverlauf

Verwenden Sie denselben Speicher und dieselbe Thread-ID, um ein Gespräch in [TypeScript](../typescript/agent.md#run-the-agent), in [Python](../python/agent.md#run-the-agent) oder über [HTTP](http.md) fortzusetzen. Eine einzelne Abfrage ohne Speicher erzeugt keinen Thread.

Setzen Sie `context`, `instructions` und `ephemeral` für jede Runde, die sie benötigt. Bei HTTP-Anfragen setzen Sie sie auf dem Server beim Aufruf von `handle`. Das SDK speichert diese Felder nicht im Gesprächsverlauf. Für das Modell sichtbare Informationen können in Antworten oder vorgeschlagenen Aufrufen wieder auftauchen.

Das SDK speichert neue Nachrichten vollständig, selbst wenn die letzte Runde das Verlaufslimit überschreitet. Beginnend mit der letzten Frage und Antwort wählt `restore()` so viele vollständige Paare aus, wie in 16 KiB passen, und gibt sie chronologisch zurück. Das SDK misst das kompakte UTF-8-JSON-Array mit `role` und `content` jeder Nachricht. Kürzere Nachrichten lassen Platz für mehr Runden. Das Limit gilt nur für das Array und schließt die übrige HTTP-Antwort aus.

Tool-Ergebnisse und Cursor werden nicht automatisch übernommen. Eine Ausnahme ist der letzte Änderungsbeleg. Das SDK kann ihn aufbewahren, selbst wenn nach Entfernen der Frage mehr als 16 KiB Verlauf verbleiben. Offene Vorschläge speichert es separat.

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

Eine Runde erlaubt fünf Generierungen. Nach vier Seitenabrufen bleibt eine Generierung für die Antwort, sofern keine Korrekturen nötig waren. Die letzte Generierung bietet nur autorisierte Änderungen an. Fordert das Modell dennoch einen Lesezugriff an, endet die Runde vor Prüfung oder Ausführung mit `max_steps`. Eine vorgeschlagene Änderung kann weiterhin geprüft und zur menschlichen Freigabe als Vorschau angezeigt werden. Gesammelte Nachweise können `limit` früher erreichen, weil der serialisierte Laufzeitbefehl vor dem Anhängen des Thread-Verlaufs in 16 KiB passen muss.

## Grenzen

Begrenzen Sie Bildschirmzustand und bisherigen Gesprächsverlauf zusammen auf 16 KiB. Die serialisierten Vorgaben einschließlich Anweisungen dürfen bis zu 64 KiB belegen. Auch die gesamte Modellanfrage einschließlich Tool-Definitionen muss vor dem Hinzufügen von Anhängen in 64 KiB passen.

Prüfen Sie bei einem [`AgentError`](errors.md#when-a-turn-stops) mit Grund `limit` das Feld `limitReason` in TypeScript oder `limit_reason` in Python. Beide SDKs protokollieren auch `limitReason` und `totalTokens`, falls verfügbar.

| Grund | Was Sie prüfen sollten |
| --- | --- |
| `request_size` | Begrenzen Sie die Frage auf 16 KiB. Die Grenze von 64 KiB gilt separat für die serialisierten Vorgaben und jede Modellanfrage. Kürzen Sie Anweisungen, Verlauf oder Tooldefinitionen. Teilen Sie große Ergebnisse in Seiten auf. Auch wenn die erste Anfrage passt, kann eine Prüfung oder die nächste Generierung das Limit überschreiten. |
| `token_budget` | Prüfen Sie Budget und Verbrauch für Generierung und Prüfung. Fehlende oder ungültige Zählwerte stoppen die Inferenz mit Budget ebenfalls. |
| Fehlt | Andere Grenzen wie die obigen für Belege und Kontext protokollieren weiterhin `limit` ohne Grund. |
