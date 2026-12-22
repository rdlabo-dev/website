---
title: "Freigabe und Wiederherstellung"
sourceRevision: 141c66126dc550d712b9e6d04d1ea0dd2951fe37e6a3bb4217d5f371b9d5fd55
---

Ein [bearbeitbares Formular](#draft-a-change-in-an-existing-form) und eine [Chatanfrage](#from-a-question-to-a-confirmed-change) benötigen beide einen [abgegrenzten Speicher und einen Dienst, der Belege aufzeichnet](../concepts/approval.md#what-the-host-guarantees). Die folgenden Beispiele sind Auszüge aus asynchronen Handlern. Ihre App stellt Formular, authentifizierten Kontext und Speicher bereit.

## Änderung in einem vorhandenen Formular entwerfen

Ein Entwurfsagent füllt ein bearbeitbares Formular ohne Tool-Zugriff aus. Ein separater Agent ohne Modell schlägt die vom Gast bearbeiteten Werte zur Freigabe vor. Verwenden Sie das Eingabeschema der Aktion nur wieder, wenn die Validierung diese Werte erhält. Nutzen Sie andernfalls ein einfaches Formularschema und wenden Sie Transformationen einmal beim Vorschlagen der Änderung an.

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

Nehmen Sie `test` in den Modulpfad auf. Rufen Sie `await fill_draft(model, form)` zum Ausfüllen des Formulars und `offer = await review(form, context)` bei **Prüfen** auf. Öffnen Sie den zurückgegebenen Thread erneut, um das Angebot fortzusetzen oder wiederherzustellen. Zeigen Sie die vollständige Vorschau und warten Sie auf eine ausdrückliche Entscheidung.

[Führen Sie das Formularbeispiel](../../test/direct.py) mit `npm test` aus. Es stellt das bearbeitete Angebot wieder her und prüft, dass die Freigabe die Änderung genau einmal speichert.

## Angebot bearbeiten und Ansicht aktualisieren

Um ein Angebot zu verwerfen und Änderungen zu prüfen, lehnen Sie zuerst die angezeigte Aktions-ID ab. Bei einer Chatnachricht allein bleibt das Angebot offen. Verwenden Sie pro Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente zu Beginn der Verarbeitung. Warten Sie vor weiteren Änderungen auf die Coroutine oder planen Sie sie ein.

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

Zeigen Sie das Angebot und übergeben Sie die tatsächliche Antwort des Gastes als `guest_message`. Speichern Sie die Thread-ID in der autorisierten Sitzung und erstellen Sie `context` beim erneuten Öffnen neu. Die App stellt `model`, `storage` und die Bestätigungsoberfläche bereit.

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
