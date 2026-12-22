---
title: "Wiederherstellung"
sourceRevision: 60e39d53404f6b408c027f39be7502b4c0aa79cb85e9560a9a827548b37f738b
---

Der Gast hat auf **Bestätigen** geklickt und die Verbindung ist abgebrochen. Die Buchung könnte bereits geändert sein. **Stellen Sie den ursprünglichen Thread wieder her, bevor Sie einen erneuten Versuch anbieten.**

## Vorgang wiederherstellen

Prüfen Sie die Berechtigung des ursprünglichen Eigentümers für die Ressource erneut. Verwenden Sie die gespeicherte Thread-ID und aktuellen Kontext.

```ts
const result = await agent.thread({ id }).restore({ context })
```

```python
result = await agent.thread(id=id).restore(context=context)
```

Aktualisieren Sie die Ansicht anhand des Vorgangsergebnisses unabhängig vom generierten Text.

| Ergebnis | Vorgehen |
| --- | --- |
| Offenes Angebot | Vollständige Vorschau anzeigen und ausdrückliche Entscheidung abwarten. |
| Aktion abgeschlossen | Bestätigung anzeigen und Datensatz neu laden. Bei Fehler nur die Abfrage wiederholen. |
| Abgelehnt oder sicher nicht ausgeführt | Gast informieren, dass die Änderung unterblieb. |
| `outcome_unknown` | Vorgang blockiert lassen und mit dem ursprünglichen Dienst klären. |
| `thread_conflict` | Vor erneutem Öffnen Eigentümer, autorisierte Tools und Vertragsversion prüfen. |

## Beleg prüfen

Jede Aktion stellt `reconcile` bereit, um den Beleg per Aktions-ID abzurufen.

- Geben Sie bei passendem Beleg `completed` zurück.
- Geben Sie `not_executed` nur zurück, wenn der ursprüngliche Vorgang nie mehr festgeschrieben werden kann.
- Geben Sie `unknown` zurück, wenn beides ungewiss ist. Ein fehlender Beleg allein ist nicht aussagekräftig. Ein Absturz zwischen dem Erfassen des Ausführungsrechts und dem Senden des Schreibauftrags kann eine dienstseitige Klärung erfordern.

Für öffentliche Bestätigungen geben Sie bei Ausführung und Abgleich dieselben Felder `status` und `text` zurück. Nehmen Sie beide ins Ausgabeschema auf. Andere Erfolgswerte erhalten eine allgemeine Bestätigung. Halten Sie private Daten aus der Nachricht heraus, da sie ins Gespräch eingeht.

Eine wiederholte identische Entscheidung kann den jüngsten Beleg liefern. Eine veraltete oder gegenteilige Entscheidung kann nichts schreiben. Die nächste gespeicherte Runde ersetzt die letzte Entscheidung. Siehe [Neustarttests](../../test/journey.py).

## Gespeicherter Zustand

Rust speichert abgeschlossene Frage-Antwort-Paare und den autorisierten Katalog. Bei der Freigabe kommen die aktuelle Frage, die Aktions-ID, der Aufruf, die Bedingungen und das Ablaufdatum hinzu. Vor dem Versand behält der Vorgang nur Zustand, ID, Namen und Frage. Bei Abschluss wird die Frage Teil des Dialogs. Für eine erneute Zustellung reichen die letzte Aktions-ID und der zugehörige Status.

## Datenverkehr sicher umstellen

Frühere Snapshot-Formate werden nicht automatisch migriert.

1. Pausieren Sie neue Schreibzugriffe auf der alten Bereitstellung. Schließen Sie dort offene Freigaben ab oder lassen Sie sie ablaufen. Gleichen Sie ungewisse Schreibvorgänge vor einem erneuten Versuch mit dem ursprünglichen Dienst ab.
2. Halten Sie alte Snapshots getrennt. Starten Sie 0.3-Threads in einem neuen Speichernamensraum für den authentifizierten Benutzer und die Ressource. Verwenden Sie eine alte Freigabe nie erneut für ein neues Tool.
3. Prüfen Sie vor der Umstellung Zugriff, Freigabe, Ablehnung und Wiederherstellung mit einer Testbuchung. Pausieren Sie für ein Rollback zuerst Schreibzugriffe und gleichen Sie die neue Bereitstellung ab. Öffnen Sie mit dem alten Code nur den alten Namensraum. Prüfen Sie Geschäftsdaten erneut, bevor Sie Änderungen annehmen.

[Freigabe](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
