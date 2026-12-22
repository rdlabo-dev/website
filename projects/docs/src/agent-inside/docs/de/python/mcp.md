---
title: "MCP-Server · Python"
sourceRevision: 82abab9683a4dbad93a1eec086bfaf342ae63343b92ab7e9ee05097a015a036a
---

Stellen Sie einem MCP-Client [aktivierte Tools](README.md#context-and-permissions) bereit. Der Client führt seine eigene Schleife aus. Der Server benötigt kein Modell.

`python -m pip install "agent-inside[mcp]==0.3.0"`

## create_mcp_server

Ersetzen Sie für das öffentliche Tool `tables` Ihrer App `example.org` durch Ihren Host und binden Sie `app` als ASGI-App ein.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

[Authentifizieren Sie Anfragen](../guides/authorization.md) und übergeben Sie bei privaten Tools über den Callback `context` aktuellen Kontext.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden eines Transports. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung sowie Ressourcen und Prompts.

Importieren Sie `register_tools` aus `agent_inside.mcp`. Rufen Sie `register_tools(server, tools=tools, context=resolve_guest)` auf einem SDK-Server der unteren Ebene auf. Der Callback erhält die Anfrage, die bei lokalem Transport fehlen kann. Der Adapter übernimmt beide Tool-Handler und lehnt Server ab, die bereits Tools verarbeiten. Übergeben Sie für Aktionen `storage` und `approve` und setzen Sie die Serverversion auf die Vertragsversion.

Siehe [Registrierungstests](../../test/mcp_read.py).

Lassen Sie bei Tools mit `x-mcp-header`-Parametern `Server.get_tool_input_schema` ungesetzt. Das MCP-SDK prüft die Anfrage anhand der für den Aufrufer sichtbaren Tools. Eine eigene Suche würde diese Prüfung überschreiben.

## Änderung im Host freigeben

Zeichnen Sie die Thread-ID auf, bevor Sie den Benutzer fragen. Teilen Sie [Buchungstools](drafts.md#from-a-question-to-a-confirmed-change), Speicher und Version mit dem Agenten, der Änderungen wiederherstellt.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Vermeiden Sie nach einem Verbindungsabbruch einen zweiten Tool-Aufruf. Rufen Sie zur Wiederherstellung `await Agent(**options).thread(id=thread_id).restore(context=context)` mit demselben autorisierten Eigentümer auf.

[Freigabe und Wiederherstellung im Host](../concepts/approval.md#mcp) · [Python-Referenz](../api/python.md#create_mcp_server)
