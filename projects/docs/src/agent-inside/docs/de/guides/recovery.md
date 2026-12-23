---
title: "Wiederherstellung"
sourceRevision: 3f792e606d56b07acddcfce0cc22f8fc98318c31475914659357486b31372d04
---

Fangen Sie Tool-Ausnahmen beim SDK-Aufruf ab. Beim Lesen oder der ersten Vorschau kann eine Ausnahme auftreten, ebenso bei der erneuten Vorschau oder dem freigegebenen Schreibvorgang während der Entscheidung. Ihre App entscheidet über einen neuen Versuch.

Bricht die Verbindung nach **Bestätigen** ab, kann die Buchung bereits geändert sein. Speichern Sie vor dem Senden der Entscheidung die Thread-ID und die angezeigte Aktions-ID in der autorisierten Sitzung.

- **Chat.** Stellen Sie mit dem Agenten den ursprünglichen Thread wieder her.
- **Funktion, Formular oder MCP.** Rufen Sie `restore` für dieselbe Aktion mit Thread-ID, eingeschränktem Speicher und ursprünglicher Vertragsversion auf. Verwenden Sie bei MCP die Serverversion.
- **Sofortige Schreibvorgänge.** Übergeben Sie zur Deduplizierung eine App-Anfrage-ID. Geht die erste Antwort vor Erhalt der Thread-ID verloren, suchen Sie vor einem weiteren Versuch die Anfrage in Ihrem Dienst.

## Abgebrochene Runden

Fangen Sie `AgentError` aus `@agent-inside/core` oder `agent_inside` ab und prüfen Sie `reason`. Die Meldung schlägt Entwicklern einen nächsten Schritt vor. Verwenden Sie für Verzweigungen die Felder, da sich der Wortlaut ändern kann. Anwendungsausnahmen und Abbruch werden separat weitergereicht. Prüfen Sie beim Rückgabewert `outcome_unknown` den ursprünglichen Schreibvorgang.

| Ausnahmefeld | Typ | Verfügbarkeit |
| --- | --- | --- |
| `reason` | string | Immer. Siehe folgende Tabelle. |
| `limitReason` (Python `limit_reason`) | string | Optionale Angabe für `limit`, entweder `request_size` oder `token_budget`. |

| Grund | Nächster Schritt |
| --- | --- |
| `thread_conflict` | Prüfen Sie Berechtigungsbereich und Thread-ID. Stellen Sie bei einer Aktion vor einer erneuten Entscheidung das letzte Angebot oder den letzten Beleg wieder her. |
| `limit` | Prüfen Sie `limitReason` (Python `limit_reason`), falls vorhanden. [Verkleinern Sie die Anfrage oder passen Sie das Budget an](context.md#limits). |
| `max_steps` | Grenzen Sie die Frage ein oder reduzieren Sie die Zahl der Abfragen. Dieselbe Anfrage kann erneut das Schrittlimit erreichen. |
| `error` | Prüfen Sie Rundenprotokoll, Anbieterantwort und Ausgabeschema. Klären Sie vor einem neuen Versuch mögliche Schreibvorgänge. |

## Abbruch

Brechen Sie die TypeScript-Anfrage mit einem `AbortSignal` ab oder beenden Sie die Python-Task. Asynchrone Lesezugriffe und Vorschauen sollten das Signal weiterleiten oder `asyncio.CancelledError` durchreichen. Synchrone Aufrufe lassen sich während der Ausführung nicht unterbrechen.

Die Laufzeit reserviert freigegebene Schreibvorgänge sowie sofortige Schreibvorgänge über Agenten oder MCP. Ein Abbruch vor der Reservierung verhindert die Ausführung. Bei einem Abbruch während der Speicherung der Reservierung schließt die Laufzeit diese ab und vermerkt `not_executed` für einen gestoppten Schreibvorgang. Nach dem Start eines reservierten Schreibvorgangs setzt sie die Ausführung fort und versucht auch bei Verbindungsabbruch, den Beleg zu speichern. Haben Sie die Thread-ID, stellen Sie den Thread zur Ergebniskontrolle wieder her.

Ein direkter Aufruf der Aktionsfunktion mit `preview: false` oder `preview=False` überspringt die Reservierung. Ein Abbruch kann den Aufruf unterbrechen und das SDK speichert keinen Beleg. Prüfen Sie vor einem neuen Versuch den Dienst anhand Ihrer App-Anfrage-ID.

## Vorgang wiederherstellen

Prüfen Sie die Berechtigung des ursprünglichen Eigentümers für die Ressource erneut. Verwenden Sie die gespeicherte Thread-ID und aktuellen Kontext.

```ts
const result = await agent.restore(threadId, { context, storage })
```

```python
result = await agent.restore(thread_id, context=context, storage=storage)
```

Die Wiederherstellung liefert den letzten Thread-Zustand. Gleichen Sie den Beleg vor der Erfolgsmeldung mit der gesendeten Aktions-ID ab. Ging eine Antwort mit einem neuen Angebot verloren, zeigen Sie die wiederhergestellte Vorschau und fragen Sie erneut. Wenden Sie die alte Entscheidung nie auf die neue ID an.

| Ergebnis | Vorgehen |
| --- | --- |
| `pending` | Zeigen Sie die vollständige Vorschau und warten Sie auf eine ausdrückliche Entscheidung. |
| `executed` | Zeigen Sie die Bestätigung und laden Sie den Datensatz neu. Wiederholen Sie bei einem Fehler nur den Lesezugriff. |
| `rejected` oder `not_executed` | Teilen Sie dem Gast mit, dass die Änderung ausgeblieben ist. |
| `outcome_unknown` | Vorgang blockiert lassen und mit dem ursprünglichen Dienst klären. |
| `null` oder `None` | Dieser Thread hat weder ein aktuelles Angebot noch einen aktuellen Beleg. |
| Ausnahme mit `thread_conflict` im Protokoll | Prüfen Sie vor dem erneuten Öffnen Eigentümer, autorisierte Tools und Vertragsversion. |

## Beleg prüfen

Hat das SDK vor dem Antwortverlust einen Beleg gespeichert, gibt `restore()` ihn zurück. Hat es nur den Schreibvorgang reserviert, liefert `restore()` ohne Toolaufruf `outcome_unknown`. Der Prozess könnte vor dem Versand oder nach dem Commit im Dienst gestoppt haben. Der ursprüngliche Thread bleibt auch nach Ablauf des Angebots gesperrt.

Prüfen Sie den ursprünglichen Vorgang im Dienst anhand der vor der Freigabe gespeicherten Aktions-ID.

- Bestätigt der Dienst die Änderung, zeigen Sie das Ergebnis und aktualisieren Sie die Buchungsansicht.
- Garantiert der Dienst, dass der ursprüngliche Schreibvorgang nie mehr wirksam werden kann, können Sie in einem neuen Thread erneut um Freigabe bitten.
- Halten Sie die Änderung andernfalls zurück und geben Sie den Fall zur Prüfung weiter. Weder ein fehlender Beleg noch eine übereinstimmende Gästezahl allein klärt den Ablauf. Ein neuer Thread erhält eine neue Aktions-ID und könnte eine frühere Änderung doppelt ausführen.

Geben Sie für eine öffentliche Bestätigung bei der Ausführung `status: "completed"` und `text` zurück. Nehmen Sie beide ins Ausgabeschema auf. Andere Erfolge erhalten eine allgemeine Bestätigung. Lassen Sie private Daten aus der Nachricht weg, da sie Teil des Gesprächs wird.

Eine wiederholte identische Entscheidung kann den jüngsten Beleg liefern. Eine veraltete oder gegenteilige Entscheidung kann nichts schreiben. Die nächste gespeicherte Runde ersetzt die letzte Entscheidung. Siehe [Neustarttests](../../test/journey.py).

## Gespeicherter Zustand

Rust speichert abgeschlossene Frage-Antwort-Paare und den autorisierten Katalog. Bei der Freigabe kommen die aktuelle Frage, Aktions-ID, Tool-ID, Aufruf, Bedingungen und Ablaufzeit hinzu. Vor dem Versand behält der Vorgang nur Zustand, Aktions-ID, Tool-ID, registrierten Namen und Frage. Bei Abschluss wird die Frage Teil des Dialogs. Für eine erneute Zustellung reichen die letzte Aktions-ID und der zugehörige Status.

## Datenverkehr sicher umstellen

Ein offenes Angebot oder ein reservierter Schreibvorgang erfordert den ursprünglich registrierten Namen und die ursprüngliche Tool-ID. Eine abweichende oder fehlende ID stoppt den Vorgang vor Vorschau, Ausführung oder Wiederherstellung. Das SDK löst eine Ausnahme aus. Ein konfigurierter Logger meldet `thread_conflict`. HTTP liefert bei einer gültigen Anfrage mit Konflikt 409 oder ein SSE-Fehlerereignis. Abschließende Belege und Verlauf bleiben bei gleichem Eigentümer, Katalog und gleicher Vertragsversion zugänglich.

Behalten Sie bei Chat-Threads aus v0.4.0 Speicherbereich, autorisierte Tools und Vertragsversion bei.

- **Offen** — Bei einer reinen UUID als Aktions-ID ist im neuen Deployment weder Freigabe noch Ablehnung möglich. Schließen Sie die Entscheidung im alten Deployment ab oder warten Sie bis zum Ablauf. Danach liefert die Wiederherstellung kein Angebot und eine neue Frage kann den UUID-Thread fortsetzen. Holen Sie für jedes neue Angebot eine neue Entscheidung ein.
- **Reserviert** — Die Wiederherstellung liefert `outcome_unknown`. Prüfen Sie vor einem weiteren Schreibvorgang auch nach Ablauf den ursprünglichen Dienst.
- **Beleg** — Die Wiederherstellung liest das gespeicherte Ergebnis ohne erneute Ausführung. Behalten Sie die ursprüngliche Aktions-ID zur Belegsuche.

Stellen Sie bei eigenen Thread-IDs Belege und reservierte Schreibvorgänge über das SDK wieder her. Beginnen Sie für weitere Fragen ein neues Gespräch mit einer vom SDK erzeugten UUID. HTTP lehnt Thread-IDs außerhalb des UUID-Formats und alte Entscheidungsformate mit 400 ab.

Schließen Sie beim Umstieg von Snapshots ohne Tool-IDs ausstehende Freigaben in der alten Bereitstellung ab oder bitten Sie in einem neuen Thread erneut um Bestätigung. Ist das Ausführungsrecht für einen Schreibvorgang bereits erfasst, **prüfen Sie vor einem erneuten Versuch den ursprünglichen Dienst anhand der Aktions-ID**. Ein Konflikt beweist nicht, dass der Schreibvorgang fehlgeschlagen ist. Ergänzen Sie fehlende IDs nicht aus dem heutigen Katalog.

### Inkompatible Speicherformate

Trennen Sie bei einer schrittweisen Aktualisierung inkompatibler Deployments Vertragsversionen und Speichernamensräume. Frühere Snapshot-Formate werden nicht automatisch migriert.

1. Pausieren Sie neue Schreibvorgänge im alten Deployment. Schließen Sie dort offene Freigaben ab oder lassen Sie sie ablaufen. Prüfen Sie unklare Schreibvorgänge vor einem erneuten Versuch beim ursprünglichen Dienst.
2. Bewahren Sie alte Snapshots getrennt auf. Starten Sie neue Threads in einem neuen Speichernamensraum für den authentifizierten Nutzer und die Ressource. Verwenden Sie eine alte Freigabe nie für ein neues Tool.
3. Prüfen Sie vor der Verkehrsumstellung Zugriff, Freigabe, Ablehnung und Wiederherstellung an einer Testbuchung. Pausieren Sie für ein Rollback zuerst Schreibvorgänge und prüfen Sie unklare Vorgänge im neuen Deployment. Öffnen Sie mit dem alten Code nur den alten Namensraum. Prüfen Sie die Geschäftsdaten erneut, bevor Sie eine Änderung annehmen.

[Freigabe](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
