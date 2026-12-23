---
title: "Tool · Python"
sourceRevision: 955b50c93ea26b0a6d84d8bd38fbeeab3176def1da75c8c1a19676cff9efab6d
---

Ein Lesetool ist eine direkt aufrufbare Funktion. Übergeben Sie dieselbe Funktion an einen [Agenten](agent.md) oder [MCP-Server](mcp.md), damit andere Aufrufer sie nutzen können.

```sh
python -m pip install agent-inside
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

Das SDK behält die Einschränkungen, Validatoren und Serialisierer von Pydantic `Annotated` bei. Direkte Python-Aufrufe verwenden Parameternamen und geben validierte Python-Werte zurück. Agenten und MCP verwenden die Eingabealiase des Schemas und erhalten serialisierte Ergebnisse. Überprüfen Sie beim Upgrade vorhandene Annotationen, besonders zuvor ignorierte Validatoren oder Aliase. Verwenden Sie Validatoren und Fabrikfunktionen für Standardwerte ohne Seiteneffekte. Bei der Fortsetzung kann die Freigabe eine erneute Validierung auslösen.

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

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview=False` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

| Option | Zweck |
| --- | --- |
| `id` | Jeder Aktion eine stabile ID wie `booking.update` zuweisen. Bei Lesevorgängen ist sie optional. |
| `preview` | Der entscheidenden Person die Änderung zeigen. |

Registrieren Sie für Schätzungen einen Lesezugriff, der den Preis liefert. Agenten und MCP-Server lehnen doppelte IDs auch für Lesezugriffe ab. Siehe [Aktionsdefinition](approval.md#define-an-action) und [Python-Referenz](../reference/python.md#tool).

Warten Sie bei Aktionen immer mit await auf das Ergebnis. Direkte Lesevorgänge behalten die synchrone oder asynchrone Aufrufweise der ursprünglichen Funktion bei.

Erlauben Sie die sofortige Ausführung, indem Sie für die reinen Schlüsselwortparameter `revision` und `action_id` Standardwerte festlegen und fehlende Werte behandeln.

## Freigabe anfordern

[Senden Sie ein Formular ohne Modell ab](approval.md#request-approval-from-a-form) oder [verwenden Sie den Chat](approval.md#request-approval-from-chat). Beide nutzen denselben [Ablauf für Bestätigung und Wiederherstellung](approval.md#confirm-or-decline).

Die Vorschau muss `summary` und eine private `revision` mit jeweils mindestens einem sichtbaren Zeichen sowie ein nicht leeres Objekt `changes` liefern. Die optionalen `warnings` bilden ein Array aus Zeichenketten. Die serialisierte Vorschau darf höchstens 16 KiB umfassen.

Senden Sie JSON-Argumente. Validatoren können Pydantic-Modelle, Datumswerte mit oder ohne Uhrzeit und endliche Dezimalzahlen liefern. Halten Sie sie deterministisch. Bei der Freigabe werden die Werte aus den gespeicherten Argumenten rekonstruiert und das Angebot erneut geprüft.

Aktivieren Sie DEBUG beim Logger `agent_inside.tools`, um direkte Lesezugriffe und Aktionen zu verfolgen. Asynchrone Handler verwenden den Aufgabenabbruch von Python.

### Versionskonflikte

Hat sich der Versionsstand ohne Schreibvorgang geändert, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Holen Sie eine neue Vorschau ein und fragen Sie erneut.

Sofortige Aufrufe liefern weder einen freigegebenen Versionsstand noch eine Aktions-ID. Nutzen Sie für dauerhafte Wiederherstellbarkeit die [Freigabe im Thread](approval.md).
