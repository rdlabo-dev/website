---
title: "Tool · Python"
sourceRevision: 6d55ad99378e014b5e9c90a594c7dad1ca84608f84106eb51c8410dc611bc975
---

Rufen Sie ein Lesetool direkt auf, lassen Sie einen [Agenten](agent.md) darauf zugreifen oder stellen Sie es über [MCP](mcp.md) bereit. Das Wheel unterstützt Standard-CPython 3.12+ unter Linux (glibc 2.17+, x86-64 oder arm64), macOS arm64 und Windows x86-64.

```sh
python -m pip install agent-inside==0.3.0
```

## Lesen

Speichern Sie diesen Code als `lookup.py` und führen Sie `python lookup.py` aus. Sie benötigen weder ein Modell noch Anmeldedaten.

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

## Kontext und Berechtigungen

Setzen Sie `enabled` für MCP explizit. Verwenden Sie `enabled=True` nur für öffentliche Daten. Nutzen Sie für ein privates Tool `booking` die Einstellung `enabled=lambda ctx: ctx.allowed` und übergeben Sie den Kontext des angemeldeten Aufrufers separat.

```python
booking(context=context)
```

Leiten Sie den Kontext aus der authentifizierten Anfrage ab. Beschränken Sie seine Dienstclients auf autorisierte Vorgänge und prüfen Sie den Zugriff bei Ausführung erneut. Siehe [Beispiel einer privaten Buchung](../../test/tools.py).

## Schemata

Die Parameterannotationen definieren die Eingaben. Ein nur per Schlüsselwort übergebenes `context` bleibt außerhalb der Modellargumente. Die Rückgabetypannotation definiert das öffentliche Ergebnis. Verwenden Sie ein [TypedDict](../../test/tools.py), um ausgewählte Felder freizugeben und private Notizen auszuschließen.

## Aktionen

Eine Änderung erfordert menschliche Freigabe. Verwenden Sie `preview` nur zur Bestätigung oder `preview_in_chat`, um eine schreibgeschützte Schätzung im Chat zu teilen. Prüfen Sie die freigegebene Revision beim Commit und stellen Sie `reconcile` bereit, um ungewisse Schreibvorgänge anhand der Aktions-ID zu klären.

[Freigabe und Wiederherstellung](drafts.md) · [Python-Referenz](../api/python.md#tool)
