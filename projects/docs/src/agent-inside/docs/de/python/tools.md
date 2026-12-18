---
title: "Typisierte Funktionen registrieren"
sourceRevision: 94c5e142a2098e237d4f3883ac86a31aada759c453979b365d25ea6d78578058
---

## Tische suchen

Verwenden Sie für diese Anfrage ein Restaurant, für das der Gast berechtigt ist. Das Modell gibt die Gruppengröße an. Ihre App entscheidet, welches Restaurant abgefragt wird.

```python
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)
```

Übergeben Sie `tools=[tables]` an `Agent` oder [bieten Sie dieselbe Abfrage über MCP an](mcp.md). Der Docstring beschreibt die Abfrage, die Parametertypen definieren die Eingabe und der Rückgabetyp bestimmt das öffentliche Ergebnis. Registrieren Sie nur Funktionen, die der Aufrufer nutzen darf. Namen müssen eindeutig sein.

## Vorschau einer Änderung

Verwenden Sie dieselbe Vorschaufunktion für ein Angebot und eine Freigabe. Die Aktion deklariert die Eingaben. Der nur per Schlüsselwort übergebbare Parameter `context` erhält private Dienste vom Host. Reservieren Sie diesen Namen für vertrauenswürdige Daten. Benennen Sie vor dem Upgrade vorhandene Geschäftsparameter namens `context` um, die nur per Schlüsselwort übergeben werden können.

```python
from agent_inside import Agent, action

def quote(guests, *, context):
    return context.booking.preview(guests)

@action(preview=quote, preview_enabled=lambda ctx: ctx.can_view)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, actions=[update], contract_version="1", approve=approve,
                 enabled=lambda name, ctx: ctx.can_edit if name == "update" else ctx.can_view)
```

Rufen Sie für „Was würde es für vier Personen kosten?“ die Methode `await agent.run(question, context=ctx)` auf. Der verfügbare Lesezugriff `preview_update` liefert eine Zusammenfassung, Änderungen und gegebenenfalls Warnungen. Er kann keine Freigabe verbrauchen. Die Vorschaufunktion muss frei von Nebenwirkungen sein und darf nur öffentliche Felder und einen privaten Revisionsstand zurückgeben. Lassen Sie `preview_enabled` weg, um die gesamte Vorschau privat zu halten.

Übergeben Sie für „Ändern Sie die Buchung auf drei Personen“ zusätzlich `operation=ctx.operation_id` und `journal=ctx.journal`. Erst dann kann die versionierte Aktion angeboten werden. Der Host prüft in derselben Transaktion erneut Eigentümerschaft, Version und Idempotenz. Siehe [Freigabe und Wiederherstellung](confirmation.md) und [MCP-Aktionen](mcp.md#offer-a-change).

## Eingaben definieren

Verwenden Sie benannte Parameter. Das SDK akzeptiert `str`, `bool`, sichere Ganzzahlen, `Literal`-Werte eines einzigen Typs, Listen und nicht rekursive `TypedDict`-Objekte. Ein Parameter wie `sku: str | None` ist trotz des zulässigen Nullwerts erforderlich. Geben Sie ihm den Standardwert `None`, damit er weggelassen werden kann. Prüfen Sie Geschäftsregeln im Handler.

## Leseergebnis validieren

Leseergebnisse unterstützen neben den Eingabetypen auch endliche Messwerte vom Typ `float` und Sammlungen öffentlicher Werte vom Typ `dict[str, T]`. Beispielsweise prüft `-> list[str]` jede von `tables` zurückgegebene Uhrzeit. Deklarieren Sie die öffentlichen Felder mit einem `TypedDict` und wählen Sie diese in der Funktion aus. Unerwartete Felder lassen die Validierung scheitern, bevor das Ergebnis das Modell oder MCP erreicht. Der Chat löst `ValueError` aus und MCP gibt einen Tool-Fehler zurück.

Prüfen Sie vor der Freigabe einer vorhandenen Funktion die gesamte Rückgabetypannotation. MCP-Clients sehen alle deklarierten Feldnamen, auch optionale, und sämtliche `Literal`-Optionen, selbst wenn keine passenden Datensätze zurückgegeben werden. Verwenden Sie einen eigenen öffentlichen Typ, wenn ein interner Datensatz private Felder enthält.

```python
from typing import TypedDict

class PublicStock(TypedDict):
    available: int
    price: float

def stock(sku: str) -> PublicStock:
    """Check availability and price."""
    row = inventory.get(sku)
    return {"available": row.available, "price": row.price}
```

Deklarieren Sie bei einem festen Datensatz, der bisher mit `dict` oder `dict[str, Any]` annotiert war, die öffentlichen Felder wie oben gezeigt. Für Sammlungen wie Bestandszahlen je Filiale eignet sich `dict[str, int]` nur, wenn alle Schlüssel und Zahlen offengelegt werden dürfen. Eine nicht unterstützte Annotation kann das Laden des gesamten MCP-Katalogs verhindern.

Eine Funktion ohne Parameter akzeptiert nur eine leere Argumentliste. Ohne Rückgabetypannotation bleibt das bisherige Verhalten für JSON-Ergebnisse erhalten. Eine nicht unterstützte Annotation löst bei der Registrierung des Lesezugriffs `TypeError` aus. Für Aktionsbelege gelten eigene [Freigaberegeln](confirmation.md).

Bei mehreren Lesezugriffen und mindestens einem annotierten Ergebnis sieht die integrierte Prüfkomponente von Chat Completions Signaturen wie `tables(guests) -> string[]`. Berücksichtigt werden nur die in diesem Schritt angebotenen Lesezugriffe. Überschreitet die Zusammenfassung 4.096 UTF-16-Codeeinheiten, lassen beide SDKs sie vollständig weg.

## Aus einer Datenbank lesen

Übergeben Sie eine autorisierte SQLite-Verbindung und ein [Modell](providers/README.md) an `ask_stock`.

```python
from agent_inside import Agent

async def ask_stock(db, model, question):
    def stock(sku: str) -> int:
        """Count bottles on hand for one SKU."""
        row = db.execute(
            "SELECT coalesce(sum(quantity), 0) FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        return row[0]

    result = await Agent(model=model, tools=[stock]).run(question)
    if result.finish_reason != "completed":
        raise RuntimeError(result.finish_reason)
    return result.text
```

Verwenden Sie für Netzwerkzugriffe asynchrone Handler. Synchrone Handler werden direkt ausgeführt. Geben Sie JSON-kompatible Werte zurück und kopieren Sie veränderliche Puffer vor der Rückgabe.

[Führen Sie das SQLite-Beispiel zur Bestandsabfrage aus](examples.md), um zwei Lesezugriffe in einer Gesprächsrunde zu sehen.

## Öffentliche Felder auswählen

Gibt eine vorhandene Funktion private Felder zurück, projizieren Sie das Ergebnis vor der Validierung, der Seiteneinteilung oder der Weitergabe an Chat und MCP. Die Rückgabetypannotation der Projektion beschreibt das öffentliche Ergebnis.

```python
from agent_inside import read

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@read(to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

Ein Aufruf von `inventory` in Ihrer eigenen Anwendung liefert weiterhin die ursprünglichen Zeilen. Bei aktivierter Seiteneinteilung bleibt ein kleines erstes Ergebnis unverändert. Sammeln Sie bei größeren Ergebnissen die JSON-Textausschnitte mit `nextCursor` und denselben Filtern. Verwerfen Sie frühere Ausschnitte, wenn `restarted` wahr ist. Aus einer einzelnen Seite lässt sich keine Gesamtsumme ableiten. Jeder Aufruf prüft den Zugriff erneut und liest aktuelle Daten. Lassen Sie bei einem nativen Cursor `paginate` weg. Eine Aktion kann mit `@action(to_model_output=...)` eine öffentliche Zeichenfolge für den Beleg auswählen. Bei einer Aktion mit Projektion muss `journal.reconcile` nach Abschluss den Rohbeleg unter `text` in derselben Struktur zurückgeben. Beide Pfade wenden dieselbe Projektion an. Ohne Projektion muss der Abgleich öffentlichen Text liefern.

## Änderung entwerfen

```python
from agent_inside import Agent

def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, proposals=[edit])
```

Ein geprüfter Vorschlag liefert `result.proposal` mit `name` und `args`. Die Funktion beschreibt das Formular und wird nie ausgeführt. Zeigen Sie den Entwurf in Ihrer App an. Ein Schreibzugriff erfordert weiterhin eine eigene Berechtigung und Freigabe.
