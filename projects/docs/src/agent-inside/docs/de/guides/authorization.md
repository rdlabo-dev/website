---
title: "MCP-Autorisierung"
sourceRevision: c3365f29b7672ad28dfede50d1953c88347428a5b6c3d0df481f6f6e3f76ee7e
---

Ein Zugriffstoken kann den Aufruf des Buchungsservers erlauben. Ihre App muss weiterhin entscheiden, **welche Buchung** der Aufrufer lesen oder ändern darf.

Prüft der Host bereits Anfragen, ordnen Sie die verifizierte Identität aktuellen Berechtigungen zu und übergeben diesen Kontext an den [TypeScript-](../typescript/mcp.md) oder [Python-Server](../python/mcp.md). Halten Sie Bearer-Token aus Tool-Argumenten, Thread-Daten und Modelleingaben heraus.

## Aufgaben des Hosts

Leiten Sie nur Anfragen für vertrauenswürdige Hosts weiter, erhalten Sie den Origin-Header über Proxys hinweg und bilden Sie Fetch-URLs aus einer vertrauenswürdigen öffentlichen Herkunft. Beide Adapter antworten bei unzulässigem Origin mit HTTP 403. Begrenzen Sie die Anfragerate, validieren Sie Eingaben und geben Sie nur bereinigte Ausgabefelder frei. Aktivieren Sie jedes MCP-Tool ausdrücklich und prüfen Sie bei der Ausführung die Berechtigungen im Dienst erneut.

TypeScript vergleicht die Anfrage-URL mit der geschützten Ressource in `protectMcp`. Leiten Sie nur Anfragen für den vertrauenswürdigen öffentlichen Host an Fetch weiter. Python verwendet die Host-Zulassungsliste des MCP-Transports. Mit OAuth gilt standardmäßig der Authority-Teil von `resource_server_url` einschließlich abweichender Ports. Übergeben Sie ohne OAuth eine nicht leere Liste `allowed_hosts`. Bei Weiterleitung über einen vertrauenswürdigen Proxy überschreibt eine explizite Liste den Standardwert.

## OAuth

Verwenden Sie für eine geschützte Ressource einen vertrauenswürdigen Aussteller.

1. Prüfen Sie die Signatur oder verwenden Sie Introspektion. Prüfen Sie Aussteller, Ablauf und Claims.
2. Geben Sie die tatsächliche Ressource und die Berechtigungsbereiche des Tokens zurück. Ergänzen Sie niemals die erwartete Zielgruppe, wenn sie fehlt.
3. Lassen Sie das MCP-SDK Ressource und erforderliche Bereiche prüfen. Verlangen Sie für gastspezifischen Zugriff eine Benutzeridentität.

## TypeScript

Übergeben Sie `protectMcp` die folgenden Optionen und anschließend einen asynchronen Handler. Dieser erhält eine Fetch-Anfrage und die geprüfte Identität ohne Rohtoken und liefert eine Antwort.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `resource` | URL | Ja | — | Öffentlicher HTTPS-Endpunkt für MCP. |
| `issuer` | URL | Ja | — | Vertrauenswürdiger HTTPS-Autorisierungsserver. |
| `verifier` | OAuthTokenVerifier | Ja | — | Bearer-Token prüfen. |
| `scopes` | string[] | Nein | `[]` | Für den Zugriff erforderliche Scopes. |

Führen Sie für diesen Prüfer `npm install @agent-inside/auth` aus. Leiten Sie sowohl die Ressource als auch ihren Metadatenpfad an diesen Fetch-Handler. Verwenden Sie den offiziellen OAuthTokenVerifier-Vertrag. Geben Sie bei ungültigen Anmeldedaten im Prüfer den SDK-Fehler für ungültige Token zurück. Stellen Sie Ihr MCP-Objekt `server` und eine Funktion `resolveGuest` bereit, die verifizierte Identitäten den App-Berechtigungen zuordnet.

```ts
import { protectMcp } from '@agent-inside/auth'
import { resolveGuest, verifier } from './auth'
import { server } from './mcp-server'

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
from auth import resolve_guest, verifier
from tools import tools

app = create_mcp_server("venue", version="1", tools=tools,
    context=lambda req: resolve_guest(req.user.access_token.subject),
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
