---
title: "MCP-Autorisierung"
sourceRevision: e853d90883df14ca99d65b89ff61213b66d4f25daba1c1e1efd1c2323b94de18
---

Ein Zugriffstoken kann den Aufruf des Buchungsservers erlauben. Ihre App muss weiterhin entscheiden, **welche Buchung** der Aufrufer lesen oder ändern darf.

Prüft der Host bereits Anfragen, ordnen Sie die verifizierte Identität aktuellen Berechtigungen zu und übergeben diesen Kontext an den [TypeScript-](../typescript/mcp.md) oder [Python-Server](../python/mcp.md). Halten Sie Bearer-Token aus Tool-Argumenten, Thread-Daten und Modelleingaben heraus.

## OAuth

Verwenden Sie für geschützte Ressourcen einen vertrauenswürdigen Aussteller und behalten Sie die Ratenbegrenzung auf dem Host bei.

1. Prüfen Sie die Signatur oder verwenden Sie Introspektion. Prüfen Sie Aussteller, Ablauf und Claims.
2. Geben Sie die tatsächliche Ressource und die Berechtigungsbereiche des Tokens zurück. Ergänzen Sie niemals die erwartete Zielgruppe, wenn sie fehlt.
3. Lassen Sie das MCP-SDK Ressource und erforderliche Bereiche prüfen. Verlangen Sie für gastspezifischen Zugriff eine Benutzeridentität.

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

| Prüfung | Erwartete Antwort |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | Metadaten der öffentlichen MCP-Ressource |
| Token für eine andere Zielgruppe | 401 |
| Gültiges Token ohne Buchungsberechtigung | 403 |

Siehe [Fetch-Tests](../../test/auth.mjs) und [ASGI-Tests](../../test/mcp_change.py).
