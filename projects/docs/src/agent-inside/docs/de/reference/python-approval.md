---
title: "API-Referenz für Freigaben (Python)"
sourceRevision: 3cfd00bde427cc46fb7b35dcc25794f49de44140d6e5eaa18e324d30bb47b412
---

## Vorschaufelder

Geben Sie diese Felder in der Vorschau zurück. Der serialisierte Vorschlag darf höchstens 16 KiB umfassen.

| Feld | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `revision` | string | Ja | — | Nicht leere private Version aller wesentlichen Bedingungen. Beim Commit erneut prüfen. |
| `summary` | string | Ja | — | Nicht leere Beschreibung der geplanten Änderung. |
| `changes` | Objekt | Ja | — | Nicht leere öffentliche Felder mit den Auswirkungen. |
| `warnings` | Liste von Zeichenketten | Nein | Keine | Vor der Entscheidung jede Warnung anzeigen. |

### Dem Nutzer Änderungen anzeigen

`context.quote(4)` berechnet die Änderung ohne Speicherung. Halten Sie `revision` vertraulich. Zeigen Sie dem Gast Zusammenfassung, Änderungen und etwaige Warnungen. Hier ist `total` in Dollar angegeben. Siehe [alle Vorschaufelder](#preview-fields).

```json
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

### Freigegebene Bedingungen beim Commit prüfen

Bei Definition von `update_booking` ergänzt das SDK `update_booking.restore()` zum Abruf eines gespeicherten Vorschlags oder Belegs. Halten Sie die Tool-ID `booking.update` konstant und behalten Sie beim erneuten Öffnen die registrierten Namen bei. Jeder Vorschlag im Thread erhält eine eindeutige `action_id` und enthält die freigegebene `revision`.

Fehlt bei `revision` oder `action_id` ein Standardwert, löst `preview=False` vor der Ausführung einen `TypeError` aus.
Deklarieren Sie für Aktionen über Agenten und MCP entweder beide Parameter `revision` und `action_id` oder keinen der beiden. Lassen Sie diese Parameter und `context`, sofern verwendet, nur als Schlüsselwortargumente zu. Bilden Sie ein gleichnamiges Geschäftsfeld `action_id` auf ein anders benanntes Toolargument ab.

Beim Commit muss `context.change` Zugriff, Gästezahl und freigegebenen Stand prüfen und höchstens einmal pro Aktions-ID speichern, alles atomar. Ändert sich die Revision und bestätigt der Dienst, dass nichts geschrieben wurde, kann der Handler `VersionConflictError` auslösen. Das SDK meldet dem Aufrufer `not_executed`.

Nutzen Sie dieselbe Vertragsversion für Erstanfrage, Entscheidung und Wiederherstellung. Direktaufrufe verwenden standardmäßig die Tool-ID.

## Entscheidungs- und Wiederherstellungsoptionen

Übergeben Sie rohe JSON-Werte mit den Python-Parameternamen. Übergeben Sie bei verschachtelten Pydantic-Modellen das ursprüngliche Dictionary, damit jede Vorschau dieselbe Eingabe einmal validiert. Nutzen Sie eindeutige Zeichenketten als Validierungsaliase. Der Wrapper reserviert `action`, `action_id`, `storage`, `version`, `preview` und `approval_timeout_ms` für den Host. Nutzen Sie bei Konflikten mit Übertragungsnamen einen Feldalias.

Nutzen Sie für Funktionen und Formulare die [Direktaufrufoptionen](python-tools.md#direct-call-options). Für Chat siehe [Entscheidungsargumente](python-agent.md#approve-or-reject-a-proposal) und [Ergebnisfelder](python-agent.md#result), für MCP die [Freigabe im Host](../examples/python-mcp.md#approve-changes-in-the-host).

## Freigabefrist festlegen

Vorschläge verfallen standardmäßig nach 15 Minuten. Übergeben Sie für fünf Minuten `approval_timeout_ms=5 * 60 * 1000` zusammen mit `context` an `update_booking`, `agent.run` oder die `handle`-Optionen des Hosts. Geben Sie die Millisekunden als positive Ganzzahl an.
Legen Sie die Dauer bei Vorschlagserstellung fest. Bei der Entscheidung ist sie unveränderlich.
Die Frist beginnt bei Ausgabe des Vorschlags durch das SDK. Die Wiederherstellung behält den Ablaufzeitpunkt bei. Bei geänderten Bedingungen beginnt für den neuen Vorschlag eine gleich lange Frist mit neuer Entscheidung. Ohne erneute Angabe gilt für die nächste Anfrage der Standardwert.

## Formular bearbeiten

Beginnen Sie mit dem [Formular-Handler](../python/approval.md#request-approval-in-a-form).

[Offenen Vorschlag ersetzen](../python/approval.md#let-users-edit-a-proposal)

### Vorschlag aus bestehendem Formular erstellen

Hier ist `form` das Buchungsformular Ihrer App. Der Nutzer kann einen vorgeschlagenen Wert vor der Vorschau bearbeiten. Ein Modell ohne Tools füllt das Formular aus. Das Formular ruft die Funktion direkt mit den bearbeiteten Werten auf.

Verwenden Sie das Eingabeschema nur wieder, wenn die Validierung bearbeitbare Werte unverändert lässt. Nutzen Sie sonst ein einfaches Formularschema und transformieren Sie die Werte einmal bei der Vorschlagserstellung.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form, storage):
    draft = await Agent(model).run(
        "Add two more guests", storage=storage, ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form, storage)
```

## Weiterführende Ressourcen

- [Speicher- und Commit-Garantien](../python/approval.md#save-changes-in-a-booking-service)
- [Wiederherstellung](../python/approval.md#recover-when-no-response-arrives-after-approval)

- [Preisberechnung](../../test/booking.py)
- [SQLite-Speicher](../../examples/storage/sqlite_store.py)
- [Formularfreigabe](../../test/direct.py)
- [Neustarttests](../../test/journey.py)
