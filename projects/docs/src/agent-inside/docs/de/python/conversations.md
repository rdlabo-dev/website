---
title: "Gespräche"
sourceRevision: 8ca1c07f76b758e9cec2eb9088c1c03891d1abc50421d440738f6e1c0c167f68
---

„Für sechs?“ ergibt nach [der ersten Verfügbarkeitsprüfung](README.md) Sinn. Erstellen Sie einmal einen Thread und rufen Sie pro Runde `await thread.run(question, context=shop)` auf. `thread.run_streamed` akzeptiert dieselben Optionen. Jeder Thread verarbeitet Runden nacheinander und speichert nur vollständige Frage-Antwort-Paare. Bei Korrekturen während einer Runde enthält die gespeicherte Frage alle von der Steuerungswarteschlange bestätigten Korrekturen in Reihenfolge. Unverarbeitete Korrekturen bleiben in der Warteschlange. Siehe [Ausführungsoptionen](api.md).

## Ein Gespräch fortsetzen

Binden Sie einmal einen Speicher an und verwenden Sie einen vertrauenswürdigen Eigentümerbereich aus der App.

```python
async def reply(agent, store, owner, question, shop, thread_id=None):
    saved = agent.threads(store)
    thread = (saved.resume_thread(thread_id, scope=owner) if thread_id is not None
              else saved.start_thread(scope=owner))
    return thread.id, await thread.run(question, context=shop)
```

Verwenden Sie eine stabile, nicht leere Eigentümerkennung. Akzeptieren Sie nie einen vom Client gelieferten Bereich. Wechseln Sie ihn, wenn dieselben Tools andere Datensätze zeigen. Bei geändertem Toolbestand beginnen Sie einen neuen Thread. Legen Sie Aufbewahrungsregeln für gespeicherte Antworten fest. Bei eigener Verlaufsverwaltung akzeptiert `agent.run(question, prior=pairs)` geordnete Frage-Antwort-Paare.

## Eine Aktion fortsetzen

Zeigen Sie bei gespeicherten Threads die ausstehende Vorschau aus dem [Journal](confirmation.md) und binden Sie die Benutzerentscheidung an das zurückgegebene `interrupt_id`.

```python
async def decide(thread, pending, approved, journal, shop):
    return await thread.resume(pending.interrupt_id, approved=approved,
                               journal=journal, context=shop)
```

Für die Freigabe muss der Host-Callback `approve` weiterhin den genauen Datensatz und die aktuellen Rechte prüfen. Eine geänderte Vorschau erfordert eine neue Entscheidung. Verwenden Sie nach Antwortverlust `recover`. Damit lässt sich keine offene Änderung freigeben.

## Nach einem Neustart wiederherstellen

[Starten Sie das SQLite-Beispiel](../../examples/python/thread.py) mit `python -I examples/python/thread.py`. Nach einem Verbindungsabbruch öffnet es die Datenbank erneut und beantwortet eine Rückfrage anhand der abgeschlossenen Gesprächsrunde.

Verwenden Sie für dauerhafte Gespräche `agent.threads(store)`. Der Host stellt einen asynchronen Kontextmanager `store(scope, thread_id)` mit exklusiver Sperre für die ganze Runde bereit. Er liefert ein Objekt mit asynchronen Methoden `load()` und `save(snapshot)`. Beim Laden wird das gespeicherte Dictionary oder für neue Gespräche `None` zurückgegeben. Jeder Speichervorgang muss unabhängig abgeschlossen werden, selbst bei Abbruch der Runde. Verwenden Sie einen vertrauenswürdigen Eigentümerbereich und ein separates Vorgangsjournal.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Beginnen Sie mit `agent.start_thread(scope=owner)`. Behalten Sie die Thread-ID und übergeben Sie vor Arbeitsbeginn ein eindeutiges, serverseitig erzeugtes `run_id` an `thread.run`. Die Wiederherstellung startet eine Abfrage mit gespeicherter Frage und abgeschlossenem Verlauf neu. Übergeben Sie aktuelle Zugriffsrechte und ursprüngliches Budget erneut. Ein dauerhaftes Budget benötigt ein stabiles, nicht leeres `budget.scope`. Wiederherstellung und Verwerfen erfordern denselben Kontobereich. Speichern Sie den Kontostand vertrauenswürdig. Bei einem Budgetstopp während der Freigabe bleibt die Entscheidung offen. Der Thread speichert Korrekturen vor der Bestätigung an die Warteschlange. Erneute Inferenz kann Kosten verursachen. Verwenden Sie für Aktionen einen versionierten Agenten und bei beiden Aufrufen die ursprünglichen Werte `operation` und `journal`. Beanspruchte Vorgänge werden per Abgleich fortgesetzt. Umgehen Sie ungewisse Ergebnisse nie durch neue Vorgänge. Beenden Sie offene Anfragen mit [discard](confirmation.md#cancel-before-dispatch). Runden mit Prüfpunkten lehnen `output` ab. Verwenden Sie für typisierte Runden einen lokalen Thread.
