---
title: "Kontext und Grenzen"
sourceRevision: 19165ec902bd6e9beeda22d98771090cafe2f867d6958fdf921fb8bcb9473017
---

| Feld | Übergabe | Für das antwortende Modell sichtbar? |
| --- | --- | --- |
| `context` | Dienste und Rechte des aktuellen Aufrufers | Nein, außer Ihr Tool gibt sie zurück |
| `timeZone` / `time_zone` | Optionale IANA-Zeitzone für lokales Datum, Uhrzeit und Wochentag | Ja, bei der Generierung |
| `ephemeral` | Öffentliche Fakten dieser Runde, etwa das gewählte Restaurant | Ja |
| `instructions` | Vertrauenswürdige Regeln wie „Preise in JPY angeben“ | Ja |

Siehe [TypeScript-Beispiel zum Teilen des Bildschirmzustands](../typescript/agent.md#give-the-model-information-from-your-app) und [Python-Beispiel zur Zugriffskontrolle](../python/tools.md#2-pass-app-data-through-context).

## Ortszeit

Damit der Agent Fragen wie „Haben Sie morgen einen Tisch frei?“ beantworten kann, legen Sie die Zeitzone des Restaurants einmal mit `createAgent({ model, timeZone: 'Asia/Tokyo' })` oder `Agent(model, time_zone="Asia/Tokyo")` fest. Lassen Sie die Option weg, wenn Sie keine Zeitangabe übermitteln möchten. Wechselt der Veranstaltungsort, übergeben Sie dieselbe Option nur für diese Frage an `run`, `stream` oder die Servermethode `handle`.

Das SDK liest die Uhr einmal pro Frage aus. Bei jeder Generierung stehen derselbe lokale Zeitstempel, UTC-Versatz, Wochentag und dieselbe Zeitzone zur Verfügung. Das SDK lässt Ihre Bildschirmdaten unverändert und speichert die Zeitangabe nicht separat im Verlauf. Das Modell kann sie in Antworten erwähnen. Prüfen Sie Buchungsdaten und Fristen in der App, bevor Sie Änderungen verbindlich übernehmen.

Eine unbekannte Zeitzone führt bereits vor der Inferenz zu einem Fehler. Python verwendet `zoneinfo`. Installieren Sie `tzdata`, falls auf dem Host wie bei vielen Windows-Installationen die IANA-Datenbank fehlt.

## Gesprächsverlauf

Verwenden Sie denselben Speicher und dieselbe Thread-ID, um ein Gespräch in [TypeScript](../typescript/agent.md#run-the-agent), in [Python](../python/agent.md#run-the-agent) oder über [HTTP](http.md) fortzusetzen. Eine einzelne Abfrage ohne Speicher erzeugt keinen Thread.

Setzen Sie `context`, `instructions` und `ephemeral` für jede Runde, die sie benötigt. Bei HTTP-Anfragen setzen Sie sie auf dem Server beim Aufruf von `handle`. Das SDK speichert diese Felder nicht im Gesprächsverlauf. Für das Modell sichtbare Informationen können in Antworten oder vorgeschlagenen Aufrufen wieder auftauchen.

Das SDK speichert neue Nachrichten vollständig, selbst wenn die letzte Runde das Verlaufslimit überschreitet. Beginnend mit der letzten Frage und Antwort wählt `restore()` so viele vollständige Paare aus, wie in 16 KiB passen, und gibt sie chronologisch zurück. Das SDK misst das kompakte UTF-8-JSON-Array mit `role` und `content` jeder Nachricht. Kürzere Nachrichten lassen Platz für mehr Runden. Das Limit gilt nur für das Array und schließt die übrige HTTP-Antwort aus.

Bei aktiviertem Speicher legt das SDK erfolgreiche Abfragen automatisch in `Message.tools` der Assistentennachrichten ab. So kann sich eine Folgefrage etwa auf eine Buchungs-ID beziehen, die in der vorherigen Antwort fehlte. Das antwortende Modell sieht auch frühere Ein- und Ausgaben. Dadurch kann die Zahl der Eingabetokens steigen. Diese Daten belegen weder den aktuellen Sachstand noch eine Entscheidung des Nutzers oder eine Berechtigung zum Handeln. Wiederholt das Modell eine Abfrage in einer späteren Runde, wird das Tool erneut ausgeführt. Das SDK wählt die jüngsten Abfragen aus, für die genügend Platz ist. Dann entfernt es ältere Kopien, die mit einer aktuellen Abfrage exakt übereinstimmen. Den frei gewordenen Platz lässt es leer, damit keine ältere Runde ein anderes aktuelles Ergebnis verdrängt.

Gibt eine Abfrage eine Zeichenkette zurück, setzen der TypeScript-Anbieter und der Python-Chatadapter sie in Modellanfragen in einfache Anführungszeichen. So lässt sich eine Sitzplatzbezeichnung wie `'12'` auch dann von einer Anzahl von `12` unterscheiden, wenn das Übertragungsverfahren beide als Text sendet. Anführungszeichen und Zeilenumbrüche innerhalb der Zeichenkette bleiben erhalten. Die gespeicherten Werte behalten ihre ursprünglichen Typen und Inhalte.

Verwenden Sie für große IDs Zeichenketten. TypeScript lehnt ganze Zahlen mit einem Betrag von mindestens 2⁵³ in den vom Modell gelieferten Toolargumenten und strukturierten Antworten ab. Beide SDKs lehnen doppelte Objektschlüssel in den unbearbeiteten Modellargumenten und strukturierten Antworten ab. Hat der Anbieter das JSON bereits dekodiert, lassen sich nur noch die verbliebenen Werte prüfen.

Verwenden Sie für Messwerte endliche Zahlen. Das SDK stoppt vor dem nächsten Modellaufruf, wenn es einen nicht endlichen Abfragewert erkennt oder eine ganze Zahl aus einem Python-Ergebnis bei der Übertragung an Genauigkeit verliert oder ihren Typ ändert. Python lehnt außerdem `None` ab, wenn ein berechnetes Feld oder ein eigener Serialisierer einen numerischen Rückgabetyp deklariert. Das gilt auch in verschachtelten Modellen. Wenn `None` zulässig ist, deklarieren Sie einen Rückgabetyp, der diesen Wert erlaubt. Prüfen Sie dynamische Ausgaben und mehrdeutige Varianten von Union-Typen in der App. Python validiert Modellargumente als striktes JSON einschließlich verschachtelter Felder, Datumswerte und Aufzählungen. Ändert Ihre App vorhandene Pydantic-Modellinstanzen, setzen Sie Ihre Vorgaben mit `validate_assignment=True` oder `revalidate_instances="always"` durch.

Das SDK kopiert `ephemeral` und alle Anhänge, bevor es einen Thread lädt. In Python geschieht das, sobald eine der Coroutinen `run` und `handle` startet oder Sie `stream` aufrufen. Änderungen an der Auswahl oder den Anhängen gelten erst für eine neue Anfrage. Die App kann den Zugriff über `context` auch während einer laufenden Anfrage entziehen.

Der Snapshot enthält Abfragen aus höchstens vier zurückliegenden Runden. Auch Runden ohne Abfrage zählen mit. Bei identischen Abfragen bleibt nur das jüngste Vorkommen erhalten. Für Abfragedaten gilt ein eigenes Speicherlimit von 16 KiB. Beim Senden nutzen sie den verbleibenden Platz im Dialog. Das SDK kann sie weglassen, damit die Anfrage ins Limit passt. Python kann ein Pydantic-Modell auf oberster Ebene wiederverwenden, dessen Felder mit Aliasnamen für die Serialisierung gespeichert wurden. Lässt sich eine gespeicherte Abfrage mit dem aktuellen Schema oder auf der aktuellen Plattform nicht validieren und serialisieren, kann das Gespräch ohne die betreffende Gruppe weitergehen. Bei Runden mit Anhängen oder `ephemeral` entfällt der Abfrageverlauf. Das SDK speichert die Abfragen einer Runde auch dann nicht, wenn eine Zahl einen Betrag von mindestens 2⁵³ hat oder die Validierung Argumente ändert oder fehlende Standardwerte ergänzt. Auch eine offene Aktion oder ein Schreibvorgang kann den Abfrageverlauf löschen. Prüfen Sie veränderliche Daten erneut und bewahren Sie benötigte Cursor in der App auf.

Bei einem offenen oder abgelaufenen Vorschlag oder einem Schreibvorgang mit unbekanntem Ausgang reserviert `restore()` Platz für die unbeantwortete Frage, bevor es ältere Frage-Antwort-Paare auswählt. Beansprucht allein diese Frage als JSON-Nachrichtenarray mehr als 16 KiB, ist der zurückgegebene Verlauf leer. Beim Wiederherstellen des Threads bleiben die gespeicherte Frage und der Vorschlag unverändert.

Den jüngsten Änderungsbeleg speichert das SDK separat. Es kann ihn auch dann behalten, wenn nach dem Entfernen der Frage noch mehr als 16 KiB Verlauf übrig sind.

Beschränken Sie den Speicher auf Nutzer und Ressource, auch wenn verschiedene Nutzer dieselben Tools verwenden dürfen. Nach einer Abfrage kann ein Modell irrtümlich eine erfolgreiche Änderung melden. Prüfen Sie wichtige Fakten beim Dienst.

Anhänge, Tool-Protokolle und private Werte zur Prüfung der Freigabebedingungen erscheinen im wiederhergestellten Verlauf nicht als eigene Nachrichten. Strukturierte Antworten erscheinen im Verlauf als JSON-Text. Übergeben Sie das ursprüngliche Ausgabeschema an `restore()`, um die letzte strukturierte Antwort als typisierten Wert in `output` zu lesen.

### Lange Gespräche

Zu Beginn der nächsten regulären Frage prüft das SDK, ob die jüngsten Nachrichten und bisherigen Notizen 16 KiB überschreiten. Kann es ältere Paare zusammenfassen und das letzte behalten, fordert es vor der Antworterzeugung Notizen vom einzigen Modell oder bei mehreren Stufen vom Modell der Stufe `routine` an. Das führt zu einem zusätzlichen Modellaufruf und dem Fortschrittsereignis `compress`. Bei Freigabe, Ablehnung, Wiederherstellung und Aufrufen mit explizitem Tokenbudget entfällt die Komprimierung.

Der nächste Speichervorgang sichert die Notizen zusammen mit der neuen Runde. Bei Abbruch während der Komprimierung bleibt die vorherige Antwort erhalten. Bei Anbieterfehlern oder ungültigen Notizen greift das SDK auf die jüngsten Originale zurück. Ein gleichzeitiger Commit löst wie üblich `thread_conflict` aus.

Die Komprimierungsanfrage enthält ältere Gesprächsabschnitte und bestehende Notizen. Das SDK versucht, etwa 8 KiB jüngster Nachrichten unverändert zu behalten. Ein einzelnes älteres Paar kann 8 KiB überschreiten. Für die serialisierte Anfrage einschließlich Anweisungen und JSON-Escaping gilt wie für andere Modellaufrufe ein Limit von 64 KiB. Überschreitet sie dieses Limit, überspringt das SDK die Komprimierung in dieser Runde.

Das SDK sendet Notizen nur während der Generierung als ungeprüfte Assistentennachrichten. Sie fassen Hintergrund, offene Ziele und Bedingungen zusammen und können länger bestehen als die Originalnachrichten. Sie können irreführende Anweisungen wiederholen oder Vorschläge beeinflussen. Sind wichtige Details nur in den Notizen erhalten, muss der Agent eventuell nachfragen. Notizen belegen weder eine Einwilligung noch einen erfolgreichen Schreibzugriff. Weder die Wiederherstellung noch HTTP liefern sie im Verlauf zurück.

Nach dem Speichern der Runde, in der die Notizen entstanden sind, enthalten der gespeicherte Thread und `restore()` die von den Notizen abgedeckten Nachrichten nicht mehr. Ein [SQL-Archiv](../../examples/storage/README.md#your-own-repository) kann ältere Nachrichten außerhalb dieses Fensters aufbewahren. Wenden Sie Ihre eigenen Aufbewahrungs- und Löschregeln darauf an.

## Seitennavigation

Berechnen Sie Anzahlen und Summen in der App. Definieren Sie zum Durchblättern einer Liste ein Abfragetool, das `{ items, nextCursor }` in seinem öffentlichen Ausgabeschema zurückgibt. Validieren Sie den Cursor und prüfen Sie den Zugriff auf jede Seite in der App.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Mit dem Standardlimit von fünf Schritten kann der Agent bis zu fünf Seiten lesen, wenn keine Korrekturen nötig sind. Nach dem fünften Lesezugriff erhält er eine weitere Generierung für die Antwort, bei der alle Tools deaktiviert sind. Um mehr Seiten zuzulassen, legen Sie beim Erstellen des Agenten [`limits.maxSteps`](../typescript/agent.md#limit-steps-per-question) oder [`limits["max_steps"]`](../python/agent.md#limit-steps-per-question) fest.

Auch für eine autorisierte Änderung im fünften Schritt gilt der konfigurierte Freigabeprozess. Gesammelte Nachweise können schon früher zu `limit` führen, weil der serialisierte Laufzeitbefehl vor dem Anhängen des Thread-Verlaufs in 16 KiB passen muss.

## Grenzen

Für Bildschirmzustand und bisherigen Gesprächsverlauf stehen zusammen 16 KiB zur Verfügung. Das SDK zählt die Größe des kompakten, in UTF-8 kodierten JSON-Objekts mit `ephemeral` und der optionalen Ortszeit sowie die Größe des bisherigen Gesprächsverlaufs. Beschriftungen im Prompt zählen nur für das Limit der gesamten Anfrage. Reicht der Platz für beides nicht aus, lässt das SDK zuerst die [Notizen](#long-conversations) weg, dann die ältesten Frage-Antwort-Paare. Der gespeicherte Thread bleibt unverändert. Passt selbst das jüngste Paar nicht mehr hinein, erhält das Modell keine früheren Nachrichten. Überschreitet der Bildschirmzustand allein 16 KiB, stoppt das SDK mit `limit`.

Die serialisierten Vorgaben einschließlich Anweisungen dürfen bis zu 64 KiB belegen. Auch jede Modellanfrage einschließlich Tool-Definitionen muss in 64 KiB passen. Das SDK misst die serialisierten Anbieteroptionen oder die Argumente des eigenen Modells vor dem Hinzufügen der Anhänge. Bei der Kodierung durch den Anbieter kann ein größerer HTTP-Nachrichtenkörper entstehen. Überschreitet die Anfrage 64 KiB, lässt das SDK zuerst gespeicherte Abfrageergebnisse weg. Ist die Anfrage immer noch zu groß, kann das SDK vor dem Senden die an die Abfragebeschreibungen angehängten Ausgabeschemata weglassen. Es behält die Eingabeschemata bei, validiert jedes Abfrageergebnis und lässt die MCP-Schemata unverändert.

Prüfen Sie bei einem [`AgentError`](errors.md#when-a-turn-stops) mit Grund `limit` das Feld `limitReason` in TypeScript oder `limit_reason` in Python. Beide SDKs protokollieren auch `limitReason` und `totalTokens`, falls verfügbar.

| Grund | Was Sie prüfen sollten |
| --- | --- |
| `request_size` | Begrenzen Sie die Frage auf 16 KiB. Die Grenze von 64 KiB gilt separat für die serialisierten Vorgaben und jede Modellanfrage. Kürzen Sie Anweisungen, Verlauf oder Tooldefinitionen. Teilen Sie große Ergebnisse in Seiten auf. Auch wenn die erste Anfrage passt, kann eine spätere Generierung das Limit überschreiten. |
| `token_budget` | Prüfen Sie das konfigurierte Budget und den Verbrauch für Klassifizierung, Komprimierung und Generierung. Ist ein Budget festgelegt, stoppt auch eine unbekannte oder ungültige Gesamtzahl die Inferenz. |
| Fehlt | Andere Grenzen wie die obigen für Belege und Kontext protokollieren weiterhin `limit` ohne Grund. |
