---
title: "MCP-Server und -Client (Python)"
sourceRevision: 59c186044f13c276f8af4f5aebededf864cfe42a112eefa5584740f8e2343abf
---

## Lokalen Server starten

Testen Sie lokal eine öffentliche Verfügbarkeitsabfrage ohne Modell oder API-Schlüssel.

```sh
python -m pip install "agent-inside[mcp]"
```

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Check table availability tonight"""
    if guests < 1:
        raise ValueError("Specify at least one guest")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

```sh
python -m pip install uvicorn
```

```python
import uvicorn

uvicorn.run(app, host="127.0.0.1", port=8000)
```

## Tool aufrufen

Verbinden Sie sich per Streamable-HTTP-Client mit `http://127.0.0.1:8000/mcp`. Listen Sie die Tools auf und rufen Sie `tables` mit `{"guests": 4}` auf. Sie sollten `19:00` und `20:00` sehen. Bei sechs Gästen bleibt nur `20:00`.

[Prüfen Sie für private Daten die Zugriffsrechte](../python/tools.md#2-pass-app-data-through-context) bei jeder Anfrage.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die öffentliche Abfrage vor dem Aufbau der Transportverbindung bei einer vorhandenen Instanz von `Server` aus dem MCP SDK.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Die Registrierung installiert Handler für Auflistung und Aufruf. Auf einem Server mit bestehenden Tool-Handlern lassen sich keine Tools registrieren.

Lassen Sie bei Parametern vom Typ `x-mcp-header` die Option `Server.get_tool_input_schema` ungesetzt. Das SDK sucht das Schema unter den für den Aufrufer sichtbaren Tools.

## Anfragen authentifizieren

[Konfigurieren Sie auf einem privaten Server OAuth zur Prüfung des Aufrufers](../python/authorization.md#protect-the-mcp-server-with-oauth) und lassen Sie den Buchungsdienst den Inhaber prüfen.

## Änderungen im Host freigeben

[Registrieren Sie die Buchungsaktion und holen Sie die Nutzerentscheidung ein](../python/approval.md#request-approval-over-mcp). Speichern Sie Serverversion und Thread-ID vor Anzeige des Vorschlags.

### Verlorene Antwort wiederherstellen

Nutzen Sie Aktion und Version des Servers. Beschränken Sie den Speicher auf den authentifizierten Nutzer und die Buchung. Öffnen Sie nach Verbindungsabbruch den gespeicherten Thread mit denselben Einstellungen und aktuellem Inhaberkontext. Senden Sie `tools/call` nicht erneut.

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

Zeigen Sie bei ausstehender Freigabe den Vorschlag erneut. Rufen Sie nach ausdrücklicher Freigabe `await update_booking(action_id=result.action_id, action="approve", **access)` auf. Bei unbekanntem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../python/approval.md#recover-when-no-response-arrives-after-approval).

[MCP-Serveroptionen und Zugriffsregeln](../reference/python-mcp.md)
