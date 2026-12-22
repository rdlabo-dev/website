---
title: "Änderungen prüfen, freigeben und wiederherstellen"
sourceRevision: 37cec7b7d1da604bf0c13593e5463ab33578e3c68cf1822a017158415aae8661
---

Beginnen Sie mit einem [bearbeitbaren Formular](#draft-a-change-in-an-existing-form) oder einer [Chatanfrage](#from-a-question-to-a-confirmed-change). Beide benötigen einen [abgegrenzten Speicher und einen Dienst, der Belege aufzeichnet](../concepts/approval.md#what-the-host-guarantees). Die folgenden Beispiele sind Auszüge aus asynchronen Handlern. Ihre App stellt Formular, authentifizierten Kontext und Speicher bereit.

## Änderung in einem vorhandenen Formular entwerfen

Ein Gast möchte einer Zweierbuchung zwei Plätze hinzufügen. Übergeben Sie dem Modell die sichtbare Gästezahl und verwenden Sie das Eingabeschema der Aktion für die Antwort. Der Entwurfsagent hat keine Tools. Der separate Formularhandler nutzt kein Modell, damit das Speichern einer Änderung keine weitere Generierung auslösen kann. Zeigen Sie den validierten Entwurf für vier Personen im Formular. Der Gast ändert ihn auf drei und wählt **Prüfen**.

Verwenden Sie ein Eingabeschema nur wieder, wenn die Validierung die bearbeitbaren Werte erhält. Transformiert ein Schema eine Eingabe, etwa durch Hinzufügen des Gastgebers zur Gästezahl, verwenden Sie für den Entwurf ein eigenes einfaches Formularschema. Wenden Sie die Transformation einmal beim Vorschlagen der bearbeiteten Eingabe an.

```python
from agent_inside import Agent
from booking import booking_tools, update

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if draft.output is not None:
        form.fill(draft.output.model_dump())

# On Review, with the edited form values
actions = Agent(tools=booking_tools, storage=storage, version="booking-v1")

async def review(form, context):
    return await actions.run({"name": "update", "args": form.values()}, context=context)
```

Nehmen Sie `test` in den Modulpfad auf. Rufen Sie `await fill_draft(model, form)` zum Ausfüllen des Formulars und `offer = await review(form, context)` bei **Prüfen** auf. Eine benannte Aktion startet einen neuen Thread. Öffnen Sie ihn mit der zurückgegebenen Thread-ID erneut, um das Angebot wiederherzustellen oder fortzusetzen. Zeigen Sie die Vorschau für drei Gäste und den neuen Preis. Die Freigabe läuft ohne Modell. Setzen Sie den Vorgang erst nach ausdrücklicher Entscheidung über diese Vorschau fort.

[Führen Sie das Formularbeispiel](../../test/direct.py) mit `./check.sh` aus. Es stellt das Angebot wieder her und prüft, dass die Freigabe genau einmal drei Gäste speichert.

## Angebot bearbeiten und Ansicht aktualisieren

Die App kann das Formular während des Ladens des Speichers bearbeitbar lassen. Eine direkte Aktion erfasst ihre Argumente, wenn das SDK mit der Aufrufverarbeitung beginnt. Warten Sie auf den Aufruf oder planen Sie die Coroutine vor dem Fortfahren ein. Verwenden Sie für jeden Vorgang aktuellen autorisierten Kontext.

Entscheidet sich der Benutzer ausdrücklich dafür, das aktuelle Angebot zu verwerfen und zu bearbeiten, lehnen Sie es zuerst ab. Eine neue Chatnachricht allein ist mehrdeutig. Halten Sie das ursprüngliche Angebot bis zur Entscheidung offen.

Verwenden Sie bei **Verwerfen und Änderungen prüfen** die ursprüngliche Angebots-ID. Ein Thread ohne Modell unterstützt `resume` und `restore`. Übermitteln Sie die bearbeiteten Werte erst nach erfolgreicher Ablehnung über den Agenten.

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## Von der Frage zur bestätigten Änderung

Verwenden Sie `preview` ausschließlich zur Bestätigung. Wählen Sie `preview_in_chat`, wenn das Modell eine schreibgeschützte Schätzung sehen darf. Beide liefern ein privates `revision`, das der Dienst beim Commit prüft.

Zeigen Sie zuerst das Angebot. Übergeben Sie die tatsächliche Antwort als `guest_message`. Erzeugen Sie niemals stellvertretend eine Einwilligung. Speichern Sie die Thread-ID in der autorisierten Sitzung. Verwenden Sie nach einem Neustart die gespeicherte ID und ein aktuelles `context`. Ihre App stellt `model`, `storage` und die Bestätigungsoberfläche bereit.

Verwenden Sie einen asynchronen Kontextmanager, der eine Zeile mit `load` und `save` liefert. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein.

[Buchungstools](../../test/booking.py) · [SQLite-Host](../../test/worker.py). Führen Sie das Beispiel mit `test` im Python-Modulpfad aus.

```python
from agent_inside import Agent
from booking import booking, booking_tools

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What if I changed my booking to four?", context=context)
# Only on the guest’s next message, after displaying the quote
offer = await thread.run(guest_message, context=context)

reopened = agent.thread(id=thread.id)
result = await reopened.restore(context=context)

if result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await reopened.resume(action_id=result.action_id, approved=approved, context=context)
if result.action_status == "completed":
    context.receipt(result.action_id)
```

Geht die Antwort verloren, [stellen Sie vor dem erneuten Versuch den ursprünglichen Thread wieder her](../concepts/recovery.md). Bei geänderten Bedingungen zeigen Sie das neue Angebot und warten auf eine neue Entscheidung. Verwenden Sie stets die mit dem Angebot angezeigte Aktions-ID.

In Python-Aktionen ist `action_id` neben `context` und `revision` ein Hostargument, das nur per Schlüsselwort übergeben wird. Geben Sie einem separaten Geschäftsfeld im Tool einen eigenen Namen und ordnen Sie es der vorhandenen Funktion zu.

## Vorgangsmeldung vom Chat trennen

Verwenden Sie `finish_reason` für die Runde und `action_status` für den Schreibzugriff. [Prüfen Sie das Ergebnis](../concepts/recovery.md) vor der Erfolgsmeldung. Schlägt das Aktualisieren des Datensatzes fehl, wiederholen Sie nur die Abfrage.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(booking(context=context))
```

Zur Wiederherstellung nach Antwortverlust siehe [Neustarttests](../../test/journey.py).
