---
title: "Tool schützen und Änderung anfordern"
sourceRevision: f74dca4c5798c18cf86ba3f10d3c8b8552c9485c5e0f042198eaaba10032fcd9
---

Beginnen Sie mit dem [schreibgeschützten Server](README.md#expose-the-same-lookup-over-mcp). Übergeben Sie bei jedem Aufruf vertrauenswürdigen Hostkontext. Prüft Ihre App Aufrufer bereits, übergeben Sie diesen Kontext direkt und überspringen die OAuth-Einrichtung.

## Vorhandenen OAuth-Aussteller verwenden

Der Prüfer des Ausstellers muss Signatur oder Introspektion, Aussteller, Ablauf und Claims validieren und die **tatsächliche** Ressource und die **tatsächlichen** Berechtigungsbereiche zurückgeben. Ergänzen Sie bei einem Token ohne Zielgruppe niemals die erwartete Zielgruppe. Das MCP-SDK prüft Ressource und erforderliche Bereiche. Ordnen Sie die verifizierte Identität den aktuellen App-Berechtigungen zu. Halten Sie Token aus Tool-Argumenten, Thread-Daten und Modelleingaben heraus. Lassen Sie die Ratenbegrenzung des Hosts aktiviert.

Verwenden Sie das MCP-Extra des Wheels. Das offizielle Python-SDK liefert Middleware und Ressourcenmetadaten. Übergeben Sie dessen TokenVerifier und AuthSettings gemeinsam.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

Verwenden Sie einen einzigen vertrauenswürdigen Aussteller und verweigern Sie gastspezifischen Zugriff bei fehlender Benutzeridentität. Testen Sie die Erkennung unter `/.well-known/oauth-protected-resource/mcp`, eine ungültige Zielgruppe (401) und unzureichende Berechtigungen (403). Siehe [ASGI-Tests](../../test/mcp_change.py).

## Änderung im Host freigeben

Verwenden Sie die [Buchungstools](drafts.md#from-a-question-to-a-confirmed-change) aus dem Chat. Teilen Sie Tools, Speicher und Vertragsversion mit dem Agenten, der Änderungen wiederherstellt. Hier holt der Host die [Freigabe](../concepts/approval.md) ein.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Rufen Sie zur Wiederherstellung `await Agent(**options).thread(id=thread_id).restore(context=context)` mit demselben autorisierten Eigentümer auf. Die MCP-Serverversion kennzeichnet auch den gespeicherten Vertrag. Eine andere Version liefert `thread_conflict`. Klären Sie vor dem Wechsel offene Vorgänge mit der ursprünglichen Version.

Der Host muss vor dem Warten die Thread-ID aufzeichnen, das vollständige Angebot in einer vertrauenswürdigen Oberfläche zeigen und die Entscheidung dieses authentifizierten Benutzers als booleschen Wert zurückgeben. Akzeptieren Sie niemals ein Freigabeflag in MCP-Argumenten. Hier läuft kein Modell. Bei Ablehnung erhalten Sie einen Ablehnungsbeleg. Bei Freigabe werden Berechtigung, Revision, Bedingungen und Ablauf erneut geprüft und die Beanspruchung vor Ausführung gespeichert. Nur Status und öffentlicher Belegtext werden über MCP übertragen.

Bei Fehler oder Verbindungsabbruch **kein weiteres tools/call senden**. Öffnen Sie den aufgezeichneten Thread mit dem [Agenten des Hosts](drafts.md#from-a-question-to-a-confirmed-change) erneut. Ein neuer MCP-Aufruf erzeugt ein separates Angebot. [Prüfen Sie zuerst den ursprünglichen Beleg](../concepts/recovery.md). Keine Antwort eines MCP-Clients, auch keine reine Formularabfrage, gilt als identitätsgebundene Freigabe. Bestätigung und Wiederherstellung liegen beim Host.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden eines Transports. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung sowie Ressourcen und Prompts.

Importieren Sie `register_tools` aus `agent_inside.mcp`. Rufen Sie `register_tools(server, tools=tools, context=resolve_guest)` auf einem SDK-Server der unteren Ebene auf. Der Callback erhält die Anfrage, die bei lokalem Transport fehlen kann. Der Adapter übernimmt beide Tool-Handler und lehnt Server ab, die bereits Tools verarbeiten. Übergeben Sie für Aktionen wie oben `storage` und `approve` und setzen Sie die Serverversion auf die Vertragsversion.

Siehe [Registrierungstests](../../test/mcp_read.py).

Lassen Sie bei Tools mit `x-mcp-header`-Parametern `Server.get_tool_input_schema` ungesetzt. Das MCP-SDK prüft die Anfrage anhand der für den Aufrufer sichtbaren Tools. Eine eigene Suche würde diese Prüfung überschreiben.
