---
title: "MCP-Server · Python"
sourceRevision: c67c855c7880966cccd7943549e6b66df447d2fd0205f06b3ff248cc661792bc
---

Starten Sie einen lokalen Server mit einer öffentlichen Abfrage. Der MCP-Client führt seine eigene Schleife aus, sodass Sie weder ein Modell noch einen API-Schlüssel benötigen.

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `name` | string | Ja | — | Servername. |
| `version` | string | Ja | — | Serverversion. |
| `tools` | Toolsequenz | Ja | — | `enabled` für jedes Tool setzen. |
| `logger` | [Logger](../guides/context.md#observing-calls) | Nein | Keine | Aufrufe und Runden protokollieren. |
| `storage` | Funktion | Aktionen | Keine | Aktuellen Kontext dem [Thread-Speicher](approval.md#thread-storage) zuordnen. |
| `preview` | Boolescher Wert | Nein | `True` | Freigaberichtlinie des Hosts. |
| `approve` | Funktion | Aktionen mit Vorschau | Keine | `offer` und `context` als Schlüsselwortargumente empfangen. Booleschen Wert direkt oder asynchron zurückgeben. Bei sofortigem Schreiben weglassen. |
| `allowed_hosts` | Liste von Zeichenketten | Ohne OAuth | Host und Port der OAuth-Ressource | Vertrauenswürdige Host-Header zulassen. |
| `context` | Funktion | Für private Tools | Keine | Aufruferkontext aus der Anfrage ermitteln, optional asynchron. |
| `auth` | AuthSettings | Mit Tokenprüfer | Keine | [OAuth-Einstellungen](../guides/authorization.md#python). |
| `token_verifier` | TokenVerifier | Mit auth | Keine | Zugriffstoken prüfen. |

Die Factory liefert eine ASGI-App. Für einen laufenden Host [registrieren Sie die Tools auf dessen Server](#add-tools-to-an-existing-server).

Speichern Sie den Code als `restaurant.py`. MCP erfordert eine explizite Einstellung für `enabled`.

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

Übergeben Sie den bestehenden `server` an `register_tools`, gefolgt von den Schlüsselwortoptionen `tools`, `context`, `storage`, `preview`, `approve` und `logger` aus der [Factory-Tabelle](#create_mcp_server). Die Funktion liefert denselben Server. Registrieren Sie die Tools vor der Transportverbindung. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Übergeben Sie einen `Server` aus der Low-Level-API des SDK. Geben Sie für private Tools `context=resolve_guest` an. Bei lokalem Transport erhält der Kontext-Callback eventuell keine Anfrage. Die Registrierung installiert Handler für Auflistung und Aufruf und lehnt Server mit vorhandenen Tool-Handlern ab. Geben Sie für Aktionen eine auf den Aufrufer beschränkte Speicher-Factory und `approve` an und verwenden Sie die Vertragsversion als Serverversion.

Lassen Sie bei `x-mcp-header`-Parametern `Server.get_tool_input_schema` ungesetzt, damit das SDK das Schema unter den für den Aufrufer sichtbaren Tools sucht.

## Änderung im Host freigeben

Importieren Sie die [definierte Aktion](approval.md#define-an-action) und die Adapter aus Ihrem Projekt. Ihre Speicher-Factory beschränkt jede Anfrage auf den authentifizierten Gast und die Buchung. Die Bestätigungsoberfläche speichert vor der Nachfrage Tool-ID, Version, Thread-ID und angezeigte Aktions-ID. Erst nach ausdrücklicher Entscheidung liefert sie einen booleschen Wert.

```python
from agent_inside.mcp import create_mcp_server
from booking import update_booking
from mcp_ui import confirm_booking_change
from database import storage_for
from auth import authenticated_guest

version = "booking-v1"
app = create_mcp_server(
    "venue",
    tools=[update_booking],
    version=version,
    storage=storage_for,
    approve=confirm_booking_change,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

Ihre Funktion `authenticated_guest(request)` liefert den Buchungsdienst des Gastes. Das SDK ruft den UI-Callback mit den Schlüsselwortargumenten `offer` und `context` auf.

Dürfen alle vom Server angebotenen Änderungen sofort ausgeführt werden, setzen Sie bei der Registrierung `preview=False` und lassen Sie `approve` weg. Behalten Sie die eingeschränkte Speicher-Factory zur Nachverfolgung von Schreibvorgängen bei. Clients können diese Option nicht über Toolargumente setzen.

Ändern sich während der Freigabe die Bedingungen, bittet MCP den Nutzer, die neuen Bedingungen in der App zu prüfen.
Die ursprüngliche Entscheidung gilt nicht für das neue Angebot. Das SDK ruft den Freigabe-Callback nur einmal pro Anfrage auf.
Öffnen Sie wie unten den gespeicherten Thread erneut, zeigen Sie das neueste Angebot und [bitten Sie um eine neue Entscheidung](approval.md)
mit der neuen Aktions-ID. Wiederholen Sie `tools/call` nicht.

### Eine verlorene Antwort wiederherstellen

Verwenden Sie die [oben importierte](#approve-a-change-in-the-host) Aktion und Speicher-Factory. Beschränken Sie den Speicher des MCP-Servers auf den authentifizierten Eigentümer und die Ressource. Nutzen Sie denselben Bereich zur Wiederherstellung. Wiederholen Sie nach Verbindungsabbruch `tools/call` nicht. Öffnen Sie den gespeicherten Thread mit derselben Konfiguration und aktuellem Eigentümerkontext erneut.

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

Zeigen Sie ein offenes Angebot erneut an. Verwenden Sie bei ausdrücklicher Freigabe `await update_booking(action_id=result.action_id, action="approve", **access)`. Bei unklarem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../guides/recovery.md#restore-the-operation).

[Python-Referenz](../reference/python.md#create_mcp_server) · [Registrierungstests](../../test/mcp_read.py)
