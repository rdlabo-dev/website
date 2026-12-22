---
title: "Tool · Python"
sourceRevision: 020c57ddee0acda307d534937c73b4e7506341882847bcbc497cc4eedabcde14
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

Eine Abfrage liefert Daten. Eine Aktion schlägt eine Änderung vor und wartet auf Freigabe.

| Option | Zweck |
| --- | --- |
| `preview` | Der entscheidenden Person die Änderung zeigen. |
| `preview_in_chat` | Auch dem Modell erlauben, eine schreibgeschützte Schätzung anzufordern. |
| `reconcile` | Bei Antwortverlust den Beleg per Aktions-ID abrufen. |

Wählen Sie eine Vorschauoption und übergeben Sie `reconcile`. Siehe [Aktionsdefinition](approval.md#define-an-action) und [Python-Referenz](../reference/python.md#tool).
