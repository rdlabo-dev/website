---
title: "Python Vorschau und Genehmigung"
sourceRevision: 10596c57388832de13da9a68587839f12a11d7195b30064df6e743594c96e103
---

Verwenden Sie einen Thread, damit das SDK auf die Freigabe wartet und das Angebot erneut prüft. Ein Formular kann dieselbe Aktion aufrufen, die Sie für Chat und MCP registrieren.

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview=False` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

[Führen Sie das vollständige Buchungsbeispiel](../../examples/python/booking.py) mit `python booking.py` nach der [Schnellstart-Einrichtung](README.md) aus. Geben Sie `Approve` oder `Reject` ein, um die Zahl der Schreibvorgänge zu sehen. Das Beispiel hält die Buchung eines Gastes für eine einzelne sequenzielle Sitzung im Arbeitsspeicher.

## Eine Aktion definieren

Geben Sie diese Felder in der Vorschau zurück. Das serialisierte Angebot darf höchstens 16 KiB umfassen.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `revision` | string | Ja | — | Nicht leere private Version aller wesentlichen Bedingungen. Beim Commit erneut prüfen. |
| `summary` | string | Ja | — | Nicht leere Beschreibung der geplanten Änderung. |
| `changes` | Objekt | Ja | — | Nicht leere öffentliche Felder mit den Auswirkungen. |
| `warnings` | Liste von Zeichenketten | Nein | Keine | Vor der Entscheidung jede Warnung anzeigen. |

Wenden Sie in `booking.py` den SDK-Dekorator `@tool` auf Ihre Funktion an. Die Buchung ist für eine bis vier Personen möglich. Hier ist `context` Ihr authentifizierter Buchungsdienst. `context.quote(4)` berechnet die Änderung ohne Speicherung. Halten Sie `revision` vertraulich und zeigen Sie dem Gast Zusammenfassung und Änderungen.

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
def update_booking(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)
```

Hier definieren Sie `update_booking`. Das SDK ergänzt `update_booking.restore()` zum Abruf eines gespeicherten Angebots oder Belegs. Die Tool-ID `booking.update` bleibt konstant. Behalten Sie beim erneuten Öffnen gespeicherter Threads die registrierten Namen bei. Jedes Angebot im Thread erhält eine eigene `action_id` und enthält die freigegebene `revision`.

Fehlt bei `revision` oder `action_id` ein Standardwert, löst `preview=False` vor der Ausführung einen `TypeError` aus.
Deklarieren Sie für Agenten- und MCP-Aktionen `context`, `revision` und `action_id` als reine Schlüsselwortparameter. Ordnen Sie ein Geschäftsfeld namens `action_id` einem eigenen Toolargument zu.

Beim Commit muss `context.change` Zugriff, Gästezahl und freigegebenen Versionsstand prüfen und höchstens einmal pro Aktions-ID speichern. All dies muss atomar erfolgen.

## Thread-Speicher

| Aufruf | Rückgabewert | Aufgabe |
| --- | --- | --- |
| `storage(thread_id)` | Asynchroner Kontextmanager | Zeile unter Worker-übergreifender exklusiver Thread-Sperre bereitstellen. |
| `await row.load()` | Dictionary oder `None` | Dekodierten Snapshot lesen oder neuen Thread signalisieren. |
| `await row.save(snapshot)` | `None` | Snapshot vor der Rückkehr festschreiben. |

Verwenden Sie für Freigaben dauerhaften Speicher. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

```python
import json
from contextlib import asynccontextmanager
from database import db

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

Schreiben Sie die Reservierung vor Ausführung der Aktion fest. Eine einzige Transaktion für die gesamte Sperrdauer würde diesen Commit verzögern.

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

## Eine Aktion als Funktion aufrufen

Übergeben Sie rohe JSON-Werte mit den Python-Parameternamen. Übergeben Sie bei einem verschachtelten Pydantic-Modell das ursprüngliche Dictionary, damit jede Vorschau dieselbe Eingabe einmal validiert. Verwenden Sie eindeutige Zeichenketten als Validierungsaliase. Der Wrapper reserviert `action`, `action_id`, `storage`, `version`, `preview` und `approval_timeout_ms` für Hostoptionen. Er lehnt auch die früheren Parameter `approve`, `reject`, `hash` und `expected_version` ab. Verwenden Sie bei gleichnamigen Übertragungsfeldern einen Feldalias. Übergeben Sie die Entscheidung derselben Funktion mit aktuellem authentifiziertem Kontext und auf denselben Gast beschränktem Speicher.

```python
from booking import update_booking

result = await update_booking(4, context=context, storage=storage)
```

Den nächsten Schritt übernimmt Ihre App. Das lokale Modul `booking_ui` zeigt das Angebot und wartet auf den Gast. Geben Sie `True` für **Genehmigen**, `False` für **Ablehnen** oder `None` beim Schließen des Dialogs zurück. Speichern Sie [Thread- und Aktions-ID](../guides/recovery.md) in der autorisierten Sitzung. Das Beispiel bleibt in einer Sitzung. Erstellen Sie bei mehreren Anfragen `context` und `storage` für jede Entscheidung neu.

```python
from booking_ui import confirm_booking_change

while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await update_booking(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Zeigen Sie bei Preisänderungen die neuen Bedingungen und holen Sie eine neue Entscheidung ein. Die Funktion nutzt standardmäßig ihre Tool-ID als Vertragsversion. Wenn Sie `version` setzen, übergeben Sie denselben Wert für Prüfung, Entscheidung und `update_booking.restore`.

## Freigabe über ein Formular anfordern

Verwenden Sie die [Buchungsaktion](#define-an-action) mit der Gästezahl aus Ihrem Formular (`guests`). Übergeben Sie bei der **Prüfung** nur bearbeitete Geschäftsfelder. Erstellen Sie Entscheidungsoptionen im authentifizierten Host nach ausdrücklicher Auswahl. Übernehmen Sie nie Anfragekörper oder Modellausgaben als Optionen. Die Aktions-ID bezeichnet ein Angebot und gewährt keine Befugnisse.

```python
offer = await update_booking(guests, context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

Speichern Sie Thread-ID und angezeigte Aktions-ID in der autorisierten Sitzung. Verwenden Sie für Entscheidungen die [obige Funktion](#call-an-action-as-a-function). Der integrierte Chat-Handler akzeptiert Chatanfragen. Ein Formular kann eine eigene Route ohne Modell nutzen.

### Freigabefrist festlegen

Angebote verfallen standardmäßig nach **15 Minuten**. Für fünf Minuten übergeben Sie `approval_timeout_ms=5 * 60 * 1000`
zusammen mit `context` in `update_booking`, `agent.run` oder den `handle`-Optionen des Hosts. Geben Sie die Millisekunden als positive ganze Zahl an.
Legen Sie die Frist beim Vorschlag fest. Die Entscheidung kann sie nicht ändern.
Die Frist beginnt mit der Angebotserstellung. Eine Wiederherstellung behält den Ablaufzeitpunkt bei. Bei geänderten Bedingungen erhält das neue Angebot
dieselbe Frist und verlangt eine neue Entscheidung. Der nächste Lauf nutzt ohne erneute Angabe den Standardwert.

### Angebot bearbeiten

Ändert der Gast die Gästezahl, lesen Sie `edited_guests` aus dem Formular. Lehnen Sie die angezeigte Aktions-ID ab, bevor Sie die neue Zahl vorschlagen. Bei einer Chatnachricht allein bleibt das Angebot offen. Nutzen Sie für jeden Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente bei Verarbeitungsbeginn. Warten Sie die Coroutine ab oder planen Sie sie vor weiteren Änderungen ein.

```python
if offer.status == "pending":
    discarded = await update_booking(action_id=offer.action_id, action="reject", context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update_booking(edited_guests, context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

Scheitert die Ablehnung oder bleibt ihr Ergebnis unklar, stoppen Sie und stellen Sie den ursprünglichen Thread wieder her. Ersetzen Sie nach einem neuen Vorschlag die Thread-ID in der autorisierten Sitzung und zeigen Sie das neue Angebot. [Senden Sie die neue Entscheidung an dieselbe Funktion](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Freigabe im Chat anfordern

Registrieren Sie für „Was kostet es für vier?“ neben der Aktion eine [Preisabfrage](../../test/booking.py). Das Modell kann den Preis ohne Angebotserstellung abfragen. Nur die entscheidende Person sieht die Freigabevorschau.

Verwenden Sie in der asynchronen Funktion den geöffneten Modellclient und den autorisierten Buchungskontext.

```python
from agent_inside import Agent
from booking import update_booking

agent = Agent(model, tools=[update_booking], version="booking-v1")
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## Freigabe über MCP anfordern

[Holen Sie die Entscheidung im authentifizierten Host ein](mcp.md#approve-a-change-in-the-host). Verwenden Sie dieselben Tools, denselben Speicher und dieselbe Vertragsversion. Speichern Sie vor der Nachfrage Thread- und Aktions-ID, damit die App ein geändertes Angebot oder eine verlorene Antwort wiederherstellen kann.

## Bestätigen oder ablehnen

Setzen Sie das [Chatbeispiel](#request-approval-from-chat) mit dem ersten Ergebnis `initial` fort. Ihre Oberfläche stellt `confirm_booking_change` bereit. Sie speichert Thread-ID und angezeigte `action_id` zur [Wiederherstellung](../guides/recovery.md), zeigt Ziel, Änderungen, Warnungen und Ablaufzeit an und wartet auf ein ausdrückliches Ja oder Nein. Geben Sie `True` zur Freigabe oder `False` zur Ablehnung zurück. Bei jedem anderen Wert, auch `None` beim Schließen des Dialogs, bleibt das Angebot offen.

Dieses Beispiel läuft in einer authentifizierten Sitzung. Erstellen Sie bei mehreren Anfragen den Gastkontext und den eingeschränkten Speicher für jede Entscheidung neu.

```python
from booking_ui import confirm_booking_change

result = initial
while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await agent.run(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Bei einer Preisänderung erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die frühere Entscheidung nie erneut. Nur `result.status == "executed"` bestätigt eine gespeicherte Änderung.

## Schreibvorgang mit unklarem Ergebnis wiederherstellen

Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und nutzen Sie aktuellen Kontext. Verwenden Sie `update_booking.restore` für ein Formular oder `agent.restore` für den Chat. Stellen Sie den gespeicherten Thread vor einem möglichen neuen Versuch wieder her.

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

## Vorgangsmeldung vom Chat trennen

Steht `result.status` auf `executed`, zeigen Sie eine Bestätigung an und laden Sie die Buchung erneut aus Ihrem Dienst. Wiederholen Sie bei einem Fehler nur den Lesezugriff.

## Änderung in einem vorhandenen Formular entwerfen

Hier ist `form` das Buchungsformular Ihrer App. Der Nutzer kann einen vorgeschlagenen Wert vor der Vorschau bearbeiten. Ein Modell ohne Tools füllt das Formular aus. Das Formular ruft die Funktion direkt mit den bearbeiteten Werten auf.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.py) · [SQLite-Speicher](../../test/worker.py) · [Freigabe per Formular](../../test/direct.py) · [Neustarttests](../../test/journey.py)
