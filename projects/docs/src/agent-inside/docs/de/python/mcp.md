---
title: "MCP-Server · Python"
sourceRevision: 21ca9c69da2c82090bf0450504ccf06aea626911bce22c40760e5653d2d9c432
---

Ein MCP-Client kann das [Tool `tables`](README.md#read) ohne Umweg über Ihren Chat-Agenten finden und aufrufen. Der Client führt seine eigene Schleife aus. Der Server benötigt kein Modell.

```sh
python -m pip install "agent-inside[mcp]==0.3.0"
```

## create_mcp_server

Übergeben Sie die Tools, die Sie bereitstellen möchten. Die öffentliche Abfrage `tables` setzt `enabled=True`. Ohne `enabled` schlägt die Registrierung fehl.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

### ASGI

Setzen Sie für einen lokalen Test `allowed_hosts=["127.0.0.1:8000"]` und speichern Sie Tool und App in `restaurant.py`. Führen Sie nach der Installation von Uvicorn `python -m uvicorn restaurant:app` aus. Verbinden Sie Ihren Client mit `http://127.0.0.1:8000/mcp`.

Verwenden Sie in der Produktion den tatsächlichen Host. Übergeben Sie für private Tools einen `context`-Callback, der bei jeder Anfrage den authentifizierten Aufrufer ermittelt.

Zur Prüfung des Aufrufers siehe [MCP-Autorisierung](../guides/authorization.md).

### Was der Client sieht

Beim Auflisten der Tools sieht der Client `tables` mit dem ganzzahligen Argument `guests`. In der Beispielabfrage ergibt ein Aufruf mit `{"guests": 6}` genau eine Uhrzeit, `20:00`. Ein Client, der MCP 2026-07-28 aushandelt, erhält `["20:00"]` als strukturierten Inhalt. Ältere Clients erhalten `{"result":["20:00"]}`.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden der Transportschicht. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=tools, context=resolve_guest)
```

Übergeben Sie einen `Server` aus der Low-Level-API des SDK. Bei lokalem Transport erhält der Kontext-Callback unter Umständen keine Anfrage. Die Registrierung richtet Handler für Auflistung und Aufruf ein und lehnt Server ab, die bereits Tools verarbeiten. Übergeben Sie für Aktionen `storage` und `approve` und verwenden Sie die Vertragsversion als Serverversion.

Lassen Sie bei `x-mcp-header`-Parametern `Server.get_tool_input_schema` ungesetzt, damit das SDK das Schema unter den für den Aufrufer sichtbaren Tools sucht.

## Änderung im Host freigeben

Verwenden Sie für MCP und Wiederherstellung dieselben [Buchungstools](drafts.md#define-an-action), denselben Speicher und dieselbe Version. Lassen Sie die Bestätigungsansicht die Thread-ID speichern, bevor sie auf den authentifizierten Nutzer wartet.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

### Eine verlorene Antwort wiederherstellen

Wiederholen Sie `tools/call` nach einem Verbindungsabbruch nicht. Öffnen Sie den gespeicherten Thread erneut mit derselben Konfiguration und dem aktuellen Kontext des Eigentümers.

```python
from agent_inside import Agent

actions = Agent(**options)
result = await actions.thread(id=thread_id).restore(context=context)
```

Steht die Entscheidung noch aus, zeigen Sie das Angebot erneut an. Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../concepts/recovery.md#restore-the-operation).

[Python-Referenz](../api/python.md#create_mcp_server) · [Registrierungstests](../../test/mcp_read.py)
