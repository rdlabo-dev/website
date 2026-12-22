---
title: "Tool · Python"
sourceRevision: 1d88648045fa1ec446d5bc159e0b027691b6df47dc27105f440fe6a8b805a0cd
---

Ein Lesetool ist eine direkt aufrufbare Funktion. Übergeben Sie dieselbe Funktion an einen [Agenten](agent.md) oder [MCP-Server](mcp.md), damit andere Aufrufer sie nutzen können.

```sh
python -m pip install agent-inside==0.3.0
```

Das Wheel unterstützt Standard-CPython 3.12+ unter Linux (glibc 2.17+, x86-64 oder arm64), macOS arm64 und Windows x86-64.

## Lesen

Speichern Sie den Code als `lookup.py` und führen Sie `python lookup.py` aus. Sie benötigen weder Modell noch API-Schlüssel.

<!-- quickstart -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

times = tables(4)
print(", ".join(times))  # 19:00, 20:00
```

Für vier Gäste liefert die Abfrage zwei Uhrzeiten. Für sechs liefert `tables(6)` nur `["20:00"]`.

## @tool()

Der Funktionsname wird zum Toolnamen für Chat und MCP.

| Definition | Zweck |
| --- | --- |
| Docstring | Dem Modell erklären, wann es das Tool nutzen soll. |
| Parameterannotationen | Argumente des Aufrufers validieren. |
| Rückgabetypannotation | Öffentliches Ergebnis validieren. |
| Funktionskörper | Dienst mit validierten Argumenten aufrufen. |
| `enabled` | [Zugriff steuern](#context-and-permissions) für jeden Aufrufer. |

## Schemata

Bei Datensätzen kann ein [TypedDict](../../test/tools.py) verfügbare Zeiten und Preise offenlegen und private Notizen ausschließen.

Lassen Sie `context` des Aufrufers nur als Schlüsselwortargument zu. Das SDK übergibt es getrennt von den Modellargumenten.

## Kontext und Berechtigungen

| `enabled` | Direkte Abfrage | Chat | MCP |
| --- | --- | --- | --- |
| Weggelassen | Erlaubt | Verfügbar | Registrierung schlägt fehl |
| `True` | Erlaubt | Verfügbar | Verfügbar |
| `False` | Verweigert | Verborgen | Verborgen |
| Prädikat | Erlaubt, wenn wahr | Sichtbar, wenn wahr | Sichtbar, wenn wahr |

Verwenden Sie `True` für öffentliche Daten. Leiten Sie bei privaten Buchungen [`context`](../guides/context.md) vom angemeldeten Gast ab und prüfen Sie die Rechte im Dienst erneut.

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## Aktionen

Agenten und MCP erfordern für Änderungen eine Freigabe. Wenn Sie eine Aktion als Funktion aufrufen, wird sie standardmäßig sofort ausgeführt.

| Option | Zweck |
| --- | --- |
| `id` | Jeder Aktion eine stabile ID wie `booking.update` zuweisen. Bei Lesevorgängen ist sie optional. |
| `preview` | Der entscheidenden Person die Änderung zeigen. |
| `preview_in_chat` | Auch dem Modell erlauben, eine schreibgeschützte Schätzung anzufordern. |
| `reconcile` | Bei Antwortverlust den Beleg per Aktions-ID abrufen. |

Wählen Sie eine Vorschauoption. Geben Sie für Agenten und MCP `reconcile` an. Jeder Agent oder MCP-Server lehnt doppelte IDs ab, auch bei Lesevorgängen. Siehe [Aktionsdefinition](approval.md#define-an-action) und [Python-Referenz](../reference/python.md#tool).

## Vorschau und Speichern über denselben Endpunkt

Aktivieren Sie bei einem Formular mit eigenem Freigabeprozess den Vorschaumodus im Servercode. Übergeben Sie die authentifizierte Buchung als Kontext. Akzeptieren Sie vom Client nur die Eingabe und den optionalen Hashwert.

```python
def quote(guests, *, context):
    return context.quote(guests)


@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: int, *, context) -> int:
    return context.save(guests)


async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

1. Lassen Sie den Hashwert weg, um `{preview, hash}` zu erhalten. Zeigen Sie die Zusammenfassung, die Änderungen und etwaige Warnungen an. Die Revision bleibt vertraulich.
2. Senden Sie nach der Bestätigung dieselbe Eingabe zusammen mit dem erhaltenen Hashwert. Bei Übereinstimmung wird die Aktion einmal pro Aufruf ohne erneute Vorschau ausgeführt und die validierte Ausgabe zurückgegeben. Bei Abweichungen erhalten Sie eine neue Vorschau. Die Struktur der Vorschauantwort muss sich von der Ihrer Ausgabe unterscheiden.
3. Prüfen Sie in Ihrem Dienst vor dem Schreiben erneut die Zugriffsrechte, das Ziel und die aktuellen Bedingungen. Der Hashwert umfasst die Tool-ID und die validierte JSON-Eingabe. Jeder kann ihn berechnen. Er belegt weder die Zustimmung noch die Aktualität und kann die erneute Ausführung wiederholter Anfragen nicht verhindern.

Gibt der Änderungshandler `{"status":"version_conflict"}` zurück, liefert der direkte Aufruf nur `{"status":"not_executed"}`. Laden Sie den Datensatz neu und bitten Sie um eine neue Entscheidung. Das Erfolgsschema gilt nur für abgeschlossene Schreibvorgänge.

Im Vorschaumodus dient dieselbe normalisierte JSON-Eingabe zur Hashberechnung, zur Vorschau und zur Ausführung. Verwenden Sie Zeichenketten als Schlüssel und bei relevanter Reihenfolge explizite Arrays. Nutzen Sie für beide Anfragen dasselbe SDK.

Direkte Aufrufe prüfen `enabled` und validieren die Eingabe und das Ausführungsergebnis. Sie stellen weder eine verwaltete Revision noch eine verwaltete Aktions-ID bereit. Ihre App ist für die Freigabe und den Umgang mit Mehrfacheinsendungen zuständig. Für eine Wiederherstellung über Neustarts hinweg verwenden Sie die [Freigabe im Thread](approval.md).

Reservieren Sie bei Aktionen `preview` und `hash` für den Aufrufer. Um beide Wege zu unterstützen, geben Sie den nur per Schlüsselwort übergebbaren Parametern `revision` und `action_id` Standardwerte und behandeln Sie ihr Fehlen ausdrücklich.
