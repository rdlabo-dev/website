---
title: "MCP-API-Referenz (Python)"
sourceRevision: c55e8b59e26bba70ad0584ee997b7dbfcf5340e7152da81843d49ae7a5cc56c3
---

## Zugriffsrechte von MCP-Clients

Das SDK prüft [`enabled`](python-tools.md#check-access-with-enabled-and-context) beim Auflisten der Tools und erneut vor der Ausführung. Verborgene Tools lassen sich auch nicht über ihren Namen aufrufen. Der Host übernimmt bei jeder Anfrage die [Autorisierung](../python/authorization.md). Lesezugriffe rufen nie die Speicher-Factory auf.

Gibt eine Abfrage ein Array zurück, erhalten MCP-Clients ab Version 2026-07-28 es direkt.

### Sofortige Ausführung erlauben

Das [Tool zum Ändern einer Buchung](../python/approval.md#ask-for-approval-before-running-a-tool) erfordert eine freigegebene Revision. Deaktivieren Sie die Freigabe nur für Handler, die Schreibvorgänge ohne Revision unterstützen. Der Host kann den Beleg über die vom SDK verwaltete ID `action_id` abrufen. MCP-Clients erhalten diese ID nicht. Darf der Server jede angebotene Änderung sofort ausführen, setzen Sie bei der Registrierung `preview=False` und lassen Sie `approve` weg. Behalten Sie die Factory für den zugriffsbeschränkten Speicher bei, um Schreibvorgänge nachzuverfolgen. Clients können diese Option nicht über Toolargumente setzen.

## create_mcp_server

| Parameter | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `name` | string | Ja | — | Servername. |
| `version` | string | Ja | — | Serverversion. |
| `title` | string | Nein | — | Anzeigename des Servers. |
| `description` | string | Nein | — | Beschreiben Sie das Angebot des Servers. |
| `icons` | Liste von `mcp.types.Icon` | Nein | — | Jedes Symbol erfordert `src` und kann `mimeType`, `sizes` und `theme` enthalten. |
| `website_url` | string | Nein | — | Website des Servers, als `websiteUrl` verfügbar. |
| `tools` | Sequenz von Tools | Ja | — | `enabled` für jedes Tool setzen. |
| `instructions` | string | Nein | — | Erklären Sie Clients, wie sie den Server verwenden. |
| `tool_options` | Zuordnung nach Tool-Namen | Nein | — | Passen Sie an, wie der Client das Tool sieht und wie es Eingaben anfordert. |
| `configure` | Funktion | Nein | — | Registrieren Sie Ressourcen, Prompts und Vervollständigungen beim offiziellen `MCPServer`. |
| `extensions` | Liste | Nein | — | Installieren Sie Erweiterungen aus dem offiziellen SDK. |
| `subscriptions` | Ereignisbus | Nein | — | Senden Sie Änderungen über einen gemeinsamen Bus an abonnierte Clients. |
| `cache_hints` | Zuordnung nach Methode | Nein | — | Geben Sie Hinweise zu Aktualität und Freigabe für zwischenspeicherbare Ergebnisse. |
| `request_state_key` | `bytes` oder `str` | Nein | Zufällig pro Serverinstanz | Verwenden Sie für Replikate, die dieselbe Eingabeanforderung bearbeiten, ein gemeinsames Geheimnis. |
| `streaming` | Boolescher Wert | Nein | `False` | Setzen Sie `True` für Zwischenmeldungen über SSE mit MCP 2026-07-28. Einfache Aufrufe können JSON zurückgeben. Bei langen Aufrufen kann das Python-SDK auch ohne Meldungen zu SSE wechseln, um die Verbindung mit Pings aufrechtzuerhalten. Standardmäßig wird nur das Endergebnis gesendet. Abonnements verwenden immer SSE. |
| `logger` | [Logger](logging.md) | Nein | Keine | Aufrufe und Runden protokollieren. |
| `storage` | Funktion | Aktionen | Keine | Aktuellen Kontext dem [Thread-Speicher](../python/storage.md) zuordnen. |
| `preview` | Boolescher Wert | Nein | `True` | Freigaberichtlinie des Hosts. |
| `approve` | Funktion | Aktionen mit Vorschau | Keine | `offer` und `context` als Schlüsselwortargumente empfangen. Booleschen Wert direkt oder asynchron zurückgeben. Bei sofortigem Schreiben weglassen. |
| `allowed_hosts` | Liste von Zeichenketten | Ohne OAuth | Host und Port der OAuth-Ressource | Vertrauenswürdige Host-Header zulassen. |
| `context` | Funktion | Für private Tools | Keine | Aufruferkontext aus der Anfrage ermitteln, optional asynchron. |
| `auth` | AuthSettings | Mit Tokenprüfer | Keine | [OAuth-Einstellungen](../python/authorization.md#protect-the-mcp-server-with-oauth). |
| `token_verifier` | TokenVerifier | Mit auth | Keine | Zugriffstoken prüfen. |

Die Felder von `name` bis `website_url` identifizieren den Server. MCP-Clients der Version 2026-07-28 erhalten sie in `_meta["io.modelcontextprotocol/serverInfo"]`. Clients mit dem früheren Initialisierungshandshake erhalten `serverInfo` im Ergebnis von `initialize`.

Ein Client, der bei fester Protokollversion [die Erkennung überspringt](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle), benötigt die Fähigkeiten und Anweisungen des Servers aus dem Cache oder muss sie mit `server/discover` abrufen. Die Serveridentität in den Antwortmetadaten enthält sie nicht.

Die Factory liefert eine ASGI-App. Für einen laufenden Host [registrieren Sie die Tools auf dessen Server](../examples/python-mcp.md#add-tools-to-an-existing-server).

## Ein Tool für MCP anpassen

Übergeben Sie `tool_options` zusammen mit `tools`. Verwenden Sie den registrierten Namen als Schlüssel.

```python
tool_options = {
    "tables": {
        "title": "Available tables",
        "annotations": {"openWorldHint": False},
    }
}
```

- `title`, `icons`, `annotations` und `_meta` beschreiben das Tool in `tools/list`. Agent Inside leitet `readOnlyHint` vom Tool ab und lehnt widersprüchliche Werte ab. Annotationen gewähren nie Zugriff.
- `request_input` erhält vor der Ausführung den Anfragekontext des offiziellen Servers. Geben Sie `InputRequiredResult` zurück, um Stammverzeichnisse, Sampling oder Eingaben anzufordern. Mit `None` fahren Sie fort. Vertrauen Sie weder Antworten noch zurückgesendetem Zustand. Nur der Callback `approve` des Hosts kann eine offene Änderung freigeben.
- `content` erhält eine Kopie des validierten Ergebnisses. Geben Sie MCP-Inhaltsblöcke wie Text, Bilder, Audio, Ressourcenlinks oder eingebettete Ressourcen zurück. Das ursprüngliche Ergebnis bleibt als `structuredContent` verfügbar. Bei einer Ausnahme beim Rendern erhält der Client den standardmäßigen JSON-Text und das Ergebnis der Operation.

## Anfragezustand schützen

Gibt eine [mehrstufige Anfrage](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) `requestState` zurück, schützt `create_mcp_server()` diesen Zustand automatisch. Das Python-SDK verschlüsselt und authentifiziert ihn. Lesen Sie den geprüften Wert mit `ctx.params.get("requestState")`. Prüfen Sie die Berechtigungen des Aufrufers in jeder Runde erneut.

Der Zustand läuft nach 10 Minuten ab. Änderungen an Wert, Ziel oder Argument führen vor der Tool-Ausführung zu `-32602`. Verwenden Sie über Neustarts und Replikate hinweg denselben Servernamen und dasselbe Geheimnis in `request_state_key` (mindestens 32 zufällige Bytes). Die SDKs nutzen verschiedene Übertragungsformate. Leiten Sie daher alle Runden an dieselbe Sprachimplementierung.

Für einen vorhandenen Server, den Sie an `register_tools()` übergeben, installieren Sie die offizielle Middleware `RequestStateBoundary` auf dem Host.

## Serverfunktionen hinzufügen

Das SDK ruft `configure` beim Erstellen der ASGI-App einmal auf. Registrieren Sie Ressourcen, URI-Vorlagen, Prompts und Vervollständigungen mit den offiziellen Dekoratoren von `MCPServer`. Übergeben Sie beispielsweise `configure=configure` an `create_mcp_server()`, um eine Tageskarte und einen Prompt bereitzustellen.

```python
from mcp.server import MCPServer


def configure(server: MCPServer) -> None:
    @server.resource("menu://{day}")
    def daily(day: str) -> str:
        return f"Menu for {day}"

    @server.prompt(name="menu")
    def menu() -> str:
        return "What is on the menu today?"
```

Erweiterungen können native Tools, Ressourcen, Middleware und eigene Methoden hinzufügen. Namen nativer Tools müssen sich von allen Agent Inside-Tool-Namen unterscheiden. Der Host steuert den Zugriff auf native Tools, Ressourcen und Prompts. Um `enabled` und den Freigabeablauf wiederzuverwenden, registrieren Sie die Funktion über `tools`.

Übergeben Sie für Änderungsmeldungen eine Instanz von `InMemorySubscriptionBus` an `subscriptions` und veröffentlichen Sie Ereignisse darüber. Beschränken Sie den Bus auf Aufrufer, die dieselben Ereignisse sehen dürfen. Achten Sie bei `cache_hints` darauf, aufruferspezifische Ergebnisse vertraulich zu behandeln.

Der HTTP-Adapter bestätigt nur unterstützte, vom Client angeforderte Meldungstypen. Alte Verbindungen kündigen keine Abonnements an und erhalten keine Cache-Hinweise.

Gibt `request_input` eine Eingabeanforderung zurück, liefern `create_mcp_server()` und `register_tools()` älteren Clients `isError: true` ohne Tool-Ausführung. MCP-Clients der Version 2026-07-28 ohne die nötige Fähigkeit erhalten den JSON-RPC-Fehler `-32021`.

Die [Protokolltests](../../test/protocol.py) zeigen eine Speisekartenressource, einen Prompt, eine Argumentvervollständigung und ein Abonnement.

## register_tools

Übergeben Sie als erstes Argument einen vorhandenen `Server`. Die Schlüsselwortargumente `tools`, `tool_options`, `context`, `storage`, `approve`, `preview` und `logger` haben dieselbe Funktion wie oben. Die Funktion gibt den Server mit installierten Handlern zurück. Der Host verwaltet Transport und Authentifizierung.

- [Python-Referenz](python.md#create_mcp_server)
- [Registrierungstests](../../test/mcp_read.py)
