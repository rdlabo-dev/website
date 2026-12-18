---
title: "Gespräche"
sourceRevision: 575c8b660a941c9b3bdd66b1e56996a6e268e1dd8673978c69f3239afe46ac60
---

Die Rückfrage „Und für sechs?“ bezieht sich auf [die erste Verfügbarkeitsprüfung](README.md). Erstellen Sie einmal einen Thread und rufen Sie für jede Gesprächsrunde `await thread.run(question, context=shop)` auf. `thread.stream` akzeptiert dieselben Optionen. Ein Thread verarbeitet seine Gesprächsrunden nacheinander und fügt nur abgeschlossene Frage-Antwort-Paare hinzu. Korrigiert ein Benutzer seine Anfrage während der Ausführung, enthält die gespeicherte Frage alle von der Steuerungswarteschlange bestätigten Korrekturen in ihrer Reihenfolge. Noch nicht verarbeitete Korrekturen bleiben in der Warteschlange. Siehe [Ausführungsoptionen](api.md).

## Ein Gespräch fortsetzen

Speichern Sie einen Snapshot in einem vertrauenswürdigen Speicher. Suchen Sie ihn anhand von authentifiziertem Mandanten und Benutzer. Laden Sie die aktuellen Dienste des Aufrufers bei jeder Anfrage separat.

```python
async def reply(agent, question, shop, owner, saved=None):
    thread = (agent.resume_thread(saved, scope=owner) if saved is not None
              else agent.start_thread(scope=owner))
    result = await thread.run(question, context=shop)
    return result, thread.snapshot()
```

Verwenden Sie für den Eigentümer eine stabile, nicht leere Zeichenfolge. In einem anderen Geltungsbereich ist keine Wiederaufnahme möglich. Akzeptieren Sie niemals einen Snapshot oder Geltungsbereich vom Client. Der Snapshot enthält Thread-ID, Geltungsbereich und Transkript, aber weder Dienste noch Freigaberechte. Können mehrere Prozesse ein Gespräch bearbeiten, sperren Sie den Speicher vom Laden über die Ausführung bis zum Speichern. Legen Sie eine Aufbewahrungsfrist für gespeicherte Antworten fest. Wenn Sie den Verlauf selbst verwalten, können Sie `agent.run(question, prior=pairs)` geordnete Frage-Antwort-Paare übergeben.

## Eine Aktion fortsetzen

Der Verlauf liefert dem Modell Kontext. Eine ausstehende Freigabe oder ein Schreibvorgang mit ungewissem Ausgang benötigt zusätzlich die [ursprüngliche Vorgangs-ID und das Journal](confirmation.md).

## Nach einem Neustart wiederherstellen

[Starten Sie das SQLite-Beispiel](../../examples/python/thread.py) mit `python -I examples/python/thread.py`. Nach einem Verbindungsabbruch öffnet es die Datenbank erneut und beantwortet eine Rückfrage anhand der abgeschlossenen Gesprächsrunde.

Für dauerhafte Gespräche übergeben Sie `storage=store` an `Agent`. Der Host stellt einen asynchronen Kontextmanager `store(scope, thread_id)` bereit, der während der gesamten Gesprächsrunde eine exklusive Sperre hält. Er liefert ein Objekt mit den asynchronen Methoden `load()` und `save(snapshot)`. Beim Laden erhalten Sie das gespeicherte Dictionary oder bei einem neuen Gespräch `None`. Jeder Speichervorgang muss unabhängig abgeschlossen werden, auch wenn der Rest der Gesprächsrunde unterbrochen wird. Verwenden Sie einen vertrauenswürdigen Eigentümerbereich und ein separates Vorgangsjournal.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Beginnen Sie mit `agent.start_thread(scope=owner)`. Bewahren Sie die Thread-ID auf und übergeben Sie vor Beginn der Arbeit eine eindeutige, serverseitig erzeugte `run_id` an `thread.run`. Bei der Wiederherstellung startet ein Lesezugriff erneut mit der gespeicherten Frage und dem abgeschlossenen Verlauf. Stellen Sie die aktuellen Zugriffsrechte und das ursprüngliche Budget erneut bereit. Ein dauerhaftes Budget erfordert einen stabilen, nicht leeren Wert für `budget.scope`. Wiederherstellen und Verwerfen erfordern denselben Kontobereich. Speichern Sie den Saldo in einem vertrauenswürdigen Speicher. Ein budgetbedingter Stopp während der Freigabe lässt die ausstehende Entscheidung verfügbar. Der Thread speichert eine Korrektur, bevor er sie gegenüber der Warteschlange bestätigt. Wiederholte Inferenz kann Kosten verursachen.

Verwenden Sie für Aktionen einen versionierten Agenten und übergeben Sie bei beiden Aufrufen die ursprünglichen Werte für `operation` und `journal`. Bereits beanspruchte Vorgänge werden durch Abgleich fortgesetzt. Starten Sie niemals einen neuen Vorgang, um ein ungewisses Ergebnis zu umgehen. Beenden Sie ausstehende Anfragen mit [discard](confirmation.md#cancel-before-dispatch). Gesprächsrunden mit Checkpoints lehnen `output` ab. Verwenden Sie für typisierte Gesprächsrunden einen über Snapshots verwalteten Thread.
