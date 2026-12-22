---
title: "Python Vorschau und Genehmigung"
sourceRevision: cce93ab07bc0e7ed1edd01041dc59f7a5a1fbdd12f37beb3069526e74cfa7109
---

Verwenden Sie einen Thread, wenn das SDK auf die Freigabe warten und das Angebot erneut prüfen soll. Chat, MCP und Formulare mit `agent.run(proposal)` unterstützen diesen Ablauf.

Ein direkter Aktionsaufruf führt den Handler standardmäßig sofort aus. Mit [`preview=True`](#preview-and-save-on-one-endpoint) wird er bei übereinstimmendem Hashwert ohne neuen Kostenvoranschlag ausgeführt. Ihre App übernimmt Bestätigung und Wiederherstellung.

Für [Aktions-IDs und die Vorschau bei direkten Aufrufen](migration.md#changes-since-0.3.0) [erstellen Sie das SDK aus dem Quellcode](../../CONTRIBUTING.md#build-and-check) mit `npm run setup`.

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

Die Tool-ID `booking.update` bleibt unverändert. Jedes Angebot im Thread erhält eine eigene `action_id` und enthält die freigegebene `revision`. Laden Sie beim direkten Speichern beide Werte aus dem Freigabeprotokoll Ihrer App für diesen Gast, diese Buchung und diese Eingabe.

Lassen Sie `context`, `revision` und `action_id` nur als Schlüsselwortargumente zu. Ordnen Sie ein Geschäftsfeld namens `action_id` einem anders benannten Toolargument zu.

Beim Commit muss `change` in einem atomaren Vorgang die Zugriffsrechte, die Gästezahl und die freigegebene Revision prüfen und höchstens einmal pro Aktions-ID speichern. Bei der Wiederherstellung liefert `receipt` den passenden Beleg, `not_executed`, wenn der Schreibvorgang definitiv nicht mehr abgeschlossen werden kann, oder `unknown` bei ungewissem Ergebnis.

## Thread-Speicher

Aktionen von Agenten und MCP benötigen persistenten Thread-Speicher. [Direkte Aufrufe](#preview-and-save-on-one-endpoint) kommen ohne ihn aus. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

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

## Vorschau und Speichern über denselben Endpunkt

Dieses Beispiel definiert ein separates Tool für direkte Aufrufe.

Verwenden Sie bei einer Buchung für eine bis vier Personen denselben Endpunkt, um den Preis anzuzeigen und die Änderung zu speichern. Aktivieren Sie den Vorschaumodus auf dem Server. Akzeptieren Sie vom Client nur die Gästezahl und den optionalen Hashwert. Ihre App stellt die authentifizierte Buchung bereit.

```python
from typing import Annotated
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

def quote(guests: Guests, *, context):
    return context.quote(guests)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: Guests, *, context) -> int:
    return context.save(guests)

async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

### Vorschau

Geben Sie aus `quote` einen Wert für `summary`, einen privaten Wert für `revision` und ein nicht leeres Objekt `changes` zurück. Die beiden Zeichenketten dürfen weder leer sein noch nur Leerraum enthalten. Die optionalen `warnings` bilden ein Array aus Zeichenketten. Die serialisierte Vorschau darf höchstens 16 KiB groß sein.

Rufen Sie `await submit(booking, 4)` auf. Zeigen Sie die Zusammenfassung, Änderungen und Warnungen aus `preview` an. Bewahren Sie den zurückgegebenen Wert `hash` für die Bestätigung auf. Die Revision bleibt vertraulich.

Verwenden Sie für direkte Vorschauen nach der Validierung JSON-kompatible Werte. Aktionen von Agenten und MCP unterstützen auch typisierte Pydantic-Modelle, die bei der Fortsetzung aus der gespeicherten Eingabe rekonstruiert werden.

### Bestätigung

Nach der Eingabevalidierung berechnet das SDK `hash`, indem es SHA-256 auf das JSON-Array `[toolId, normalizedInput]` anwendet. Verwenden Sie für beide Anfragen dasselbe SDK.

| Entscheidung des Gastes | Serveraufruf | Ergebnis |
| --- | --- | --- |
| Vier Personen bestätigen | `await submit(booking, 4, hash)` | `save` ohne neuen Kostenvoranschlag ausführen und das validierte Ergebnis zurückgeben. |
| Auf drei Personen ändern | `await submit(booking, 3, hash)` | Neue Vorschau anzeigen und erneut fragen. |
| Abbrechen | Kein Aufruf | Die Buchung bleibt unverändert. |

Im Vorschaumodus erhalten beide Callbacks normalisiertes JSON. Verwenden Sie Zeichenketten als Schlüssel und bei relevanter Reihenfolge explizite Arrays. Die Ausgabe im Erfolgsfall muss sich von `{preview, hash}` unterscheiden.

### Versionskonflikte

Hat sich die Revision geändert und wurde nichts geschrieben, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Fordern Sie eine neue Vorschau an und fragen Sie erneut.

Direkte Aufrufe liefern weder eine verwaltete Revision noch eine verwaltete Aktions-ID. Für eine Wiederherstellung über Neustarts hinweg verwenden Sie die [Freigabe im Thread](#define-an-action).

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.py) · [SQLite-Speicher](../../test/worker.py) · [Freigabe per Formular](../../test/direct.py) · [Neustarttests](../../test/journey.py)
