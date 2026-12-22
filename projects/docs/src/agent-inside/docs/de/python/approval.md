---
title: "Freigabe implementieren · Python"
sourceRevision: d23b216358d84be68cc1f5a8c126f3fb70b796cdd4b82da53fed55bcee9e4118
---

Eine Aktion kann im Chat oder in einem Formular beginnen. In beiden Fällen entsteht ein Angebot, das der Nutzer prüfen kann, bevor die App etwas speichert.

## Eine Aktion definieren

Diese Buchung ist für eine bis vier Personen möglich. Hier ist `context` Ihr Buchungsdienst mit Authentifizierung. `quote(4)` berechnet die Änderung, ohne sie zu speichern. Behandeln Sie `revision` vertraulich und zeigen Sie dem Gast die Zusammenfassung und die Änderungen.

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
from typing import Annotated, Literal, TypedDict
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: Guests, *, context, revision=None, action_id=None) -> Receipt:
    """Change the number of guests on my booking"""
    if revision is None and action_id is None:
        approval = context.approval
        revision, action_id = approval.revision, approval.action_id
    if not revision or not action_id:
        raise ValueError("Missing approval")
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Verwenden Sie dasselbe Tool für Formular, Chat und MCP. Beim direkten Speichern stellt der authentifizierte Dienst `context.approval` mit der freigegebenen `revision` und einer für diese Übermittlung stabilen `action_id` bereit. Lesen Sie beide Werte aus Ihrem eigenen Freigabeprotokoll. Leiten Sie sie niemals aus dem Hashwert der Eingabe ab. Bei Agenten- und MCP-Aufrufen liefert der verwaltete Freigabeprozess beide Werte.

Lassen Sie `context`, `revision` und `action_id` nur als Schlüsselwortargumente zu. Ordnen Sie ein Geschäftsfeld namens `action_id` einem anders benannten Toolargument zu.

Beim Commit muss `change` in einem atomaren Vorgang die Zugriffsrechte, die Gästezahl und die freigegebene Revision prüfen und höchstens einmal pro Aktions-ID speichern. Bei der Wiederherstellung liefert `receipt` den passenden Beleg, `not_executed`, wenn der Schreibvorgang definitiv nicht mehr abgeschlossen werden kann, oder `unknown` bei ungewissem Ergebnis.

## Thread-Speicher

Aktionen von Agenten und MCP benötigen persistenten Thread-Speicher. [Direkte Aufrufe](README.md#preview-and-save-on-one-endpoint) kommen ohne ihn aus. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

```python
import json
from contextlib import asynccontextmanager

@asynccontextmanager
async def storage(thread_id):
    class Row:
        async def load(self):
            data = await db.read_snapshot(thread_id)
            return None if data is None else json.loads(data)

        async def save(self, snapshot):
            await db.commit_snapshot(thread_id, json.dumps(snapshot))

    async with db.thread_lock(thread_id):
        yield Row()
```

Das SDK übergibt ein Snapshot-Objekt an `save`. Geben Sie aus `load` das dekodierte Objekt zurück, bei einem neuen Thread `None`. Halten Sie pro Thread eine exklusive Sperre über alle Worker hinweg. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch beim Erfassen des Ausführungsrechts vor der Aktion. Eine einzige Transaktion für die gesamte Sperrdauer würde diesen Commit verzögern.

## Von der Frage zur bestätigten Änderung

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

Das Modell kann über `preview_in_chat` einen Kostenvoranschlag anfordern. Verwenden Sie `preview`, wenn nur die Person, die die Änderung bestätigt, das Angebot sehen soll.

Verwenden Sie in Ihrer asynchronen Funktion den geöffneten Modellclient und den autorisierten Buchungskontext. Zeigen Sie den Kostenvoranschlag an und warten Sie auf die nächste Nachricht. Die Reservierung bleibt bei zwei Personen.

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What would four guests cost?", context=context)
```

Übergeben Sie die Nachricht des Gastes erst dann an denselben Thread, wenn der Gast eine Änderung verlangt. `confirm_in_app` steht für Ihre Benutzeroberfläche. Zeigen Sie jedes Mal die vollständige Vorschau und warten Sie auf ein ausdrückliches Ja oder Nein.

```python
result = await thread.run("Change my booking to four.", context=context)
while result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await thread.resume(action_id=result.action_id, approved=approved, context=context)
```

Ändert sich der Preis, erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die vorherige Entscheidung niemals erneut. Nur `result.action_status == "completed"` bestätigt, dass die Änderung gespeichert wurde.

### Nach Verlust einer Antwort erneut öffnen

Speichern Sie `thread.id` in der autorisierten Sitzung, bevor Sie ein Angebot anzeigen. Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und verwenden Sie aktuellen Kontext. Stellen Sie den gespeicherten Thread wieder her, bevor Sie einen neuen Versuch erwägen.

```python
reopened = agent.thread(id=saved_thread_id)
pending = await reopened.restore(context=context)
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit `reopened` und dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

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

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.py) · [SQLite-Speicher](../../test/worker.py) · [Freigabe per Formular](../../test/direct.py) · [Neustarttests](../../test/journey.py)
