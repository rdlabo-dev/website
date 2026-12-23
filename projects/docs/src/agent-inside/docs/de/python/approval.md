---
title: "Python Vorschau und Genehmigung"
sourceRevision: 94955e8ba0c4c4eb0ec450285dd20cea874f889fc42f9789806e550512f7ecd5
---

Verwenden Sie einen Thread, damit das SDK auf die Freigabe wartet und das Angebot erneut prüft. Ein Formular kann dieselbe Aktion aufrufen, die Sie für Chat und MCP registrieren.

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview=False` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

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

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=preview)
def update(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Die Tool-ID `booking.update` bleibt konstant. Jedes Angebot im Thread erhält eine eigene `action_id` und enthält die freigegebene `revision`.

Fehlt bei `revision` oder `action_id` ein Standardwert, löst `preview=False` vor der Ausführung einen `TypeError` aus.
Deklarieren Sie für Agenten- und MCP-Aktionen `context`, `revision` und `action_id` als reine Schlüsselwortparameter. Ordnen Sie ein Geschäftsfeld namens `action_id` einem eigenen Toolargument zu.

Beim Commit muss `change` Zugriff, Gästezahl und freigegebenen Versionsstand prüfen und höchstens einmal pro Aktions-ID speichern. All dies muss atomar erfolgen.

## Thread-Speicher

Verwenden Sie für Freigaben dauerhaften Speicher. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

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

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

## Eine Aktion als Funktion aufrufen

Übergeben Sie rohe JSON-Werte mit den Python-Parameternamen. Übergeben Sie bei einem verschachtelten Pydantic-Modell das ursprüngliche Dictionary, damit jede Vorschau dieselbe Eingabe einmal validiert. Verwenden Sie eindeutige Zeichenketten als Validierungsaliase. Der Wrapper reserviert `approve`, `reject`, `storage`, `version`, `preview` und `approval_timeout_ms` für Hostoptionen. Er lehnt auch die früheren Parameter `hash` und `expected_version` ab. Verwenden Sie bei gleichnamigen Übertragungsfeldern einen Feldalias. Übergeben Sie die Entscheidung derselben Funktion mit aktuellem authentifiziertem Kontext und auf denselben Gast beschränktem Speicher.

```python
result = await update(4, context=context, storage=storage)
while result.status == "pending":
    if await confirm_in_app(result):
        result = await update(approve=result.action_id, context=context, storage=storage)
    else:
        result = await update(reject=result.action_id, context=context, storage=storage)
```

Zeigen Sie bei Preisänderungen die neuen Bedingungen und holen Sie eine neue Entscheidung ein. Die Funktion nutzt standardmäßig ihre Tool-ID als Vertragsversion. Wenn Sie `version` setzen, übergeben Sie denselben Wert für Prüfung, Entscheidung und `update.restore`.

## Freigabe über ein Formular anfordern

Übergeben Sie bei der **Prüfung** nur bearbeitete Geschäftsfelder. Erstellen Sie Entscheidungsoptionen im authentifizierten Host nach ausdrücklicher Auswahl. Übernehmen Sie nie Anfragekörper oder Modellausgaben als Optionen. Die Aktions-ID bezeichnet ein Angebot und gewährt keine Befugnisse.

```python
offer = await update(form.values()["guests"], context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

Speichern Sie Thread-ID und angezeigte Aktions-ID in der autorisierten Sitzung. Verwenden Sie für Entscheidungen die [obige Funktion](#call-an-action-as-a-function). Der integrierte Chat-Handler akzeptiert Chatanfragen. Ein Formular kann eine eigene Route ohne Modell nutzen.

### Freigabefrist festlegen

Angebote verfallen standardmäßig nach **15 Minuten**. Für fünf Minuten übergeben Sie `approval_timeout_ms=5 * 60 * 1000`
zusammen mit `context` in `update`, `agent.run` oder den `handle`-Optionen des Hosts. Geben Sie die Millisekunden als positive ganze Zahl an.
Legen Sie die Frist beim Vorschlag fest. Die Entscheidung kann sie nicht ändern.
Die Frist beginnt mit der Angebotserstellung. Eine Wiederherstellung behält den Ablaufzeitpunkt bei. Bei geänderten Bedingungen erhält das neue Angebot
dieselbe Frist und verlangt eine neue Entscheidung. Der nächste Lauf nutzt ohne erneute Angabe den Standardwert.

### Angebot bearbeiten

Um ein Angebot zu verwerfen und Änderungen zu prüfen, lehnen Sie zuerst die angezeigte Aktions-ID ab. Bei einer Chatnachricht allein bleibt das Angebot offen. Verwenden Sie pro Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente zu Beginn der Verarbeitung. Warten Sie vor weiteren Änderungen auf die Coroutine oder planen Sie sie ein.

```python
if offer.status == "pending":
    discarded = await update(reject=offer.action_id, context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update(form.values()["guests"], context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

Scheitert die Ablehnung oder bleibt ihr Ergebnis unklar, stoppen Sie und stellen Sie den ursprünglichen Thread wieder her. Ersetzen Sie nach einem neuen Vorschlag die gespeicherte Thread-ID in der autorisierten Sitzung und [holen Sie eine neue Entscheidung ein](#confirm-or-decline).

<a id="from-a-question-to-a-confirmed-change"></a>

## Freigabe im Chat anfordern

Registrieren Sie für „Was kostet es für vier?“ neben der Aktion eine [Preisabfrage](../../test/booking.py). Das Modell kann den Preis ohne Angebotserstellung abfragen. Nur die entscheidende Person sieht die Freigabevorschau.

Verwenden Sie in der asynchronen Funktion den geöffneten Modellclient und den autorisierten Buchungskontext.
```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, version="booking-v1")
offer = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## Freigabe über MCP anfordern

[Holen Sie die Entscheidung im authentifizierten Host ein](mcp.md#approve-a-change-in-the-host). Verwenden Sie dieselben Tools, denselben Speicher und dieselbe Vertragsversion. Speichern Sie vor der Nachfrage Thread- und Aktions-ID, damit die App ein geändertes Angebot oder eine verlorene Antwort wiederherstellen kann.

## Bestätigen oder ablehnen

Ersetzen Sie für ein Formular unten `agent.run` durch `update`. Im Chat steht `confirm_in_app` für Ihre Oberfläche. Zeigen Sie Ziel, Änderungen, Warnungen und Ablaufzeit. Warten Sie bei jedem Angebot auf ein ausdrückliches Ja oder Nein. Erstellen Sie für jede Anfrage den authentifizierten Kontext neu. Speichern Sie die angezeigte `action_id` zusammen mit der Thread-ID zur [Wiederherstellung](../guides/recovery.md).

```python
result = offer
while result.status == "pending":
    approved = await confirm_in_app(result)
    result = await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

Bei einer Preisänderung erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die frühere Entscheidung nie erneut. Nur `result.status == "executed"` bestätigt eine gespeicherte Änderung.

## Schreibvorgang mit unklarem Ergebnis wiederherstellen

Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und nutzen Sie aktuellen Kontext. Verwenden Sie `update.restore` für ein Formular oder `agent.restore` für den Chat. Stellen Sie den gespeicherten Thread vor einem möglichen neuen Versuch wieder her.

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

## Vorgangsmeldung vom Chat trennen

Zeigen Sie nur bei `executed` eine Erfolgsmeldung an. Schlägt das Aktualisieren des Datensatzes fehl, wiederholen Sie nur den Lesezugriff.

```python
if result.status == "executed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## Änderung in einem vorhandenen Formular entwerfen

Der Nutzer kann einen vorgeschlagenen Wert vor der Vorschau bearbeiten. Ein Modell ohne Tools füllt das Formular aus. Das Formular ruft die Funktion direkt mit den bearbeiteten Werten auf.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if isinstance(draft.output, update.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.py) · [SQLite-Speicher](../../test/worker.py) · [Freigabe per Formular](../../test/direct.py) · [Neustarttests](../../test/journey.py)
