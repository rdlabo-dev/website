---
title: "MCP-Server · Python"
sourceRevision: 0f1f4b6553ce941b23c4f982cb2e82a69945294604e9d17d64b074bb1551df03
---

Starten Sie einen lokalen Server mit einer öffentlichen Abfrage. Der MCP-Client führt seine eigene Schleife aus, sodass Sie weder ein Modell noch einen API-Schlüssel benötigen.

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

Speichern Sie den Code als `restaurant.py` (Python 3.12 oder neuer). MCP erfordert eine ausdrückliche Einstellung für `enabled`.

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server("restaurant", version="1", tools=[tables],
                        allowed_hosts=["127.0.0.1:8000"])
```

```sh
python -m uvicorn restaurant:app --host 127.0.0.1 --port 8000
```

### Was der Client sieht

Rufen Sie in einem anderen Terminal `tables` für sechs Gäste auf. Das einzige erwartete Ergebnis ist `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Verbinden Sie sich in einem Streamable HTTP-Client mit `http://127.0.0.1:8000/mcp` und listen Sie die Tools auf. MCP 2026-07-28 gibt für diesen Aufruf `["20:00"]` als strukturierten Inhalt zurück. Ältere Clients und die obige Anfrage erhalten `{"result":["20:00"]}`.

### ASGI

Verwenden Sie in der Produktion den tatsächlichen Host. Geben Sie für private Tools einen `context`-Callback an.

## Berechtigungen für mehrere Aufrufer gemeinsam nutzen

Verwenden Sie `tool` und `create_mcp_server` von oben weiter. Der Chataufruf verwendet Ihr konfiguriertes Modell und kann Kosten verursachen. Der Gast im Beispiel kann die Buchung für 19:00 Uhr einsehen. Ermitteln Sie in Ihrer App den Gast anhand der [authentifizierten Anfrage](../guides/authorization.md) und prüfen Sie die Berechtigung im Dienst erneut.

```python
from types import SimpleNamespace
from agent_inside import Agent

@tool(enabled=lambda guest: guest.can_view)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

tools = [booking]
guest = SimpleNamespace(can_view=True, time="19:00")
time = booking(context=guest)

async def ask(model, guest):
    return await Agent(model, tools=tools).run("When is my booking?", context=guest)

private_app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda request: request.state.guest)
```

Rufen Sie `await ask(model, guest)` auf, solange der Modellclient geöffnet ist. Für MCP muss die Authentifizierungs-Middleware bei jeder Anfrage `request.state.guest` setzen.

Wird der Zugriff verweigert, schlägt der direkte Aufruf fehl und das Tool bleibt in Chat und MCP verborgen.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden der Transportschicht. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Übergeben Sie einen `Server` aus der Low-Level-API des SDK. Geben Sie für private Tools `context=resolve_guest` an. Bei lokalem Transport erhält der Kontext-Callback eventuell keine Anfrage. Die Registrierung installiert Handler für Auflistung und Aufruf und lehnt Server mit vorhandenen Tool-Handlern ab. Geben Sie für Aktionen eine auf den Aufrufer beschränkte Speicher-Factory und `approve` an und verwenden Sie die Vertragsversion als Serverversion.

Lassen Sie bei `x-mcp-header`-Parametern `Server.get_tool_input_schema` ungesetzt, damit das SDK das Schema unter den für den Aufrufer sichtbaren Tools sucht.

## Änderung im Host freigeben

Verwenden Sie für MCP und Wiederherstellung dieselben [Buchungstools](approval.md#define-an-action), denselben eingeschränkten Speicher und dieselbe Version. Die Bestätigungsoberfläche muss Tool-ID, Version, Thread-ID und angezeigte Aktions-ID speichern, bevor sie auf den authentifizierten Nutzer wartet. `storage_for(context)` ist der auf authentifizierten Eigentümer und Ressource beschränkte App-Adapter.

```python
async def approve(*, offer, context):
    return await confirm_in_app(context, offer.thread_id, offer.action_id, offer)

options = dict(tools=booking_tools, version="booking-v1")
app = create_mcp_server(
    "venue",
    **options,
    storage=storage_for,
    approve=approve,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

Dürfen alle vom Server angebotenen Änderungen sofort ausgeführt werden, setzen Sie bei der Registrierung `preview=False` und lassen Sie `approve` weg. Behalten Sie die eingeschränkte Speicher-Factory zur Nachverfolgung von Schreibvorgängen bei. Clients können diese Option nicht über Toolargumente setzen.

Ändern sich während der Freigabe die Bedingungen, bittet MCP den Nutzer, die neuen Bedingungen in der App zu prüfen.
Die ursprüngliche Entscheidung gilt nicht für das neue Angebot. Das SDK ruft den Freigabe-Callback nur einmal pro Anfrage auf.
Öffnen Sie wie unten den gespeicherten Thread erneut, zeigen Sie das neueste Angebot und [bitten Sie um eine neue Entscheidung](approval.md)
mit der neuen Aktions-ID. Wiederholen Sie `tools/call` nicht.

### Eine verlorene Antwort wiederherstellen

Beschränken Sie den Speicher des MCP-Servers auf den authentifizierten Eigentümer und die Ressource. Verwenden Sie denselben Bereich zur Wiederherstellung. Wiederholen Sie nach Verbindungsabbruch `tools/call` nicht. Öffnen Sie den gespeicherten Thread mit derselben Konfiguration und aktuellem Eigentümerkontext erneut.

```python
access = dict(context=context, storage=storage_for(context), version=options["version"])
result = await update.restore(thread_id, **access)
```

Zeigen Sie ein offenes Angebot erneut an. Verwenden Sie bei ausdrücklicher Freigabe `await update(approve=result.action_id, **access)`. Bei unklarem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../guides/recovery.md#restore-the-operation).

[Python-Referenz](../reference/python.md#create_mcp_server) · [Registrierungstests](../../test/mcp_read.py)
