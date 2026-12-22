---
title: "MCP-Autorisierung"
sourceRevision: 1d5b5ef623f05f0d786cb3d7fb158596606a5b42eea5925bbdcc9a628a088f01
---

Leiten Sie bei jeder Anfrage den Tool-Kontext vom authentifizierten Aufrufer ab. Überprüft Ihr Host die Aufrufer bereits, übergeben Sie den Kontext direkt an den [TypeScript-](../typescript/mcp.md) oder [Python-Server](../python/mcp.md).

## OAuth

Der Prüfer des Ausstellers muss Signatur oder Introspektion, Aussteller, Ablauf und Claims validieren und die **tatsächliche** Ressource und die **tatsächlichen** Berechtigungsbereiche zurückgeben. Ergänzen Sie bei einem Token ohne Zielgruppe niemals die erwartete Zielgruppe. Das MCP-SDK prüft Ressource und erforderliche Bereiche. Ordnen Sie die verifizierte Identität den aktuellen App-Berechtigungen zu. Halten Sie Token aus Tool-Argumenten, Thread-Daten und Modelleingaben heraus. Lassen Sie die Ratenbegrenzung des Hosts aktiviert.

## TypeScript

Führen Sie für diesen Prüfer `npm install @agent-inside/auth@0.3.0` aus. Leiten Sie sowohl die Ressource als auch ihren Metadatenpfad an diesen Fetch-Handler. Verwenden Sie den offiziellen OAuthTokenVerifier-Vertrag. Geben Sie bei ungültigen Anmeldedaten im Prüfer den SDK-Fehler für ungültige Token zurück. Stellen Sie Ihr MCP-Objekt `server` und eine Funktion `resolveGuest` bereit, die verifizierte Identitäten den App-Berechtigungen zuordnet.

```ts
import { protectMcp } from '@agent-inside/auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier, scopes: ['booking'],
}, async (request, identity) => {
  const context = await resolveGuest(identity)
  return server.handle(request, { context })
})
```

## Python

Verwenden Sie das MCP-Extra des Wheels. Das offizielle Python-SDK liefert Middleware und Ressourcenmetadaten. Übergeben Sie dessen TokenVerifier und AuthSettings gemeinsam. Der Host stellt `tools`, `verifier` und `resolve_guest` bereit.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## Bereitstellung prüfen

Verwenden Sie einen einzigen vertrauenswürdigen Aussteller und verweigern Sie gastspezifischen Zugriff bei fehlender Benutzeridentität. Testen Sie die Erkennung unter `/.well-known/oauth-protected-resource/mcp`, eine ungültige Zielgruppe (401) und unzureichende Berechtigungen (403). Siehe [Fetch-Tests](../../test/auth.mjs) und [ASGI-Tests](../../test/mcp_change.py).
