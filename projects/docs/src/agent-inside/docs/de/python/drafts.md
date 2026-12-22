---
title: "Freigabe implementieren · Python"
sourceRevision: 9c649b7b10a19c6bd7d512fb58450538c4fc9fa0d5f643a979cdd1d4fba000be
---

Eine Aktion kann im Chat oder in einem Formular beginnen. In beiden Fällen entsteht ein Angebot, das der Nutzer prüfen kann, bevor die App etwas speichert.

## Eine Aktion definieren

Hier ist `context` Ihr Buchungsdienst mit Authentifizierung. `quote(4)` berechnet die Änderung, ohne sie zu speichern. Behandeln Sie `revision` vertraulich und zeigen Sie dem Gast die Zusammenfassung und die Änderungen.

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```python
from typing import Literal, TypedDict
from agent_inside import tool

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: int, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: int, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Beim Commit muss `change` in einem atomaren Vorgang die Zugriffsrechte und die freigegebene Revision prüfen und höchstens einmal pro Aktions-ID speichern. Bei der Wiederherstellung liefert `receipt` den passenden Beleg, `not_executed`, wenn der Schreibvorgang definitiv nicht mehr abgeschlossen werden kann, oder `unknown` bei ungewissem Ergebnis.

## Von der Frage zur bestätigten Änderung

Das Modell kann über `preview_in_chat` einen Kostenvoranschlag anfordern. Verwenden Sie `preview`, wenn nur die Person, die die Änderung bestätigt, das Angebot sehen soll. Nutzen Sie persistenten Speicher mit exklusiver Sperre pro Thread. Stellen Sie einen asynchronen Kontextmanager bereit, der eine Zeile mit `load` und `save` liefert. Schließen Sie jeden Speichervorgang vor der Rückkehr per Commit ab.

Zeigen Sie das Angebot an. Übergeben Sie die nächste Nachricht des Gastes als `guest_message` und zeigen Sie ein daraus entstehendes Angebot in Ihrer Bestätigungsansicht an. Speichern Sie die Thread-ID in der autorisierten Sitzung und holen Sie beim erneuten Öffnen aktuellen Kontext ein.

```python
from agent_inside import Agent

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

Binden Sie die Entscheidung an die angezeigte Aktions-ID. Ändern sich die Bedingungen, zeigen Sie die neue Vorschau an und warten Sie auf eine weitere Entscheidung. Geht die Antwort verloren, stellen Sie den ursprünglichen Thread wieder her, bevor Sie einen erneuten Versuch anbieten.

In Python-Aktionen ist `action_id` neben `context` und `revision` ein Hostargument, das nur per Schlüsselwort übergeben wird. Geben Sie einem separaten Geschäftsfeld im Tool einen eigenen Namen und ordnen Sie es der vorhandenen Funktion zu.

## Änderung in einem vorhandenen Formular entwerfen

Der Nutzer kann einen vorgeschlagenen Wert bearbeiten, bevor er eine Vorschau anfordert. Ein Modell ohne Tools füllt das Formular aus. Ein separater Agent ohne Modell schlägt die bearbeitete Aktion vor.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```python
from agent_inside import Agent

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

Rufen Sie `await fill_draft(model, form)` zum Ausfüllen des Formulars und `offer = await review(form, context)` bei **Prüfen** auf. Öffnen Sie den zurückgegebenen Thread erneut, um das Angebot fortzusetzen oder wiederherzustellen. Zeigen Sie die vollständige Vorschau und warten Sie auf eine ausdrückliche Entscheidung.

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

## Vorgangsmeldung vom Chat trennen

Verwenden Sie `finish_reason` für die Runde und `action_status` für den Schreibvorgang. Schlägt das Aktualisieren der Ansicht fehl, wiederholen Sie nur den Lesevorgang.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## Weiterführende Informationen

[Speicher und Commit-Garantien](../concepts/approval.md#what-the-host-guarantees) · [Wiederherstellung](../concepts/recovery.md)

[Preisberechnung](../../test/booking.py) · [SQLite-Speicher](../../test/worker.py) · [Freigabe per Formular](../../test/direct.py) · [Neustarttests](../../test/journey.py)
