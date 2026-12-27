---
title: "MCP-API-Referenz (TypeScript)"
sourceRevision: c1c1928c0541787f396f9cbfe5f553d55414d099678def2d694a42b836c5da94
---

## Zugriffsrechte von MCP-Clients

Das SDK prüft [`enabled`](typescript-tools.md#access-control-and-visibility) beim Auflisten der Tools und erneut vor der Ausführung. Verborgene Tools lassen sich auch nicht über ihren Namen aufrufen. Der Host übernimmt bei jeder Anfrage die [Autorisierung](../typescript/authorization.md). Lesezugriffe rufen nie die Speicher-Factory auf.

Gibt eine Abfrage ein Array zurück, erhalten MCP-Clients ab Version 2026-07-28 es direkt.

### Sofortige Ausführung erlauben

Das [Tool zum Ändern einer Buchung](../typescript/approval.md#ask-for-approval-before-running-a-tool) erfordert eine freigegebene Revision. Deaktivieren Sie die Freigabe nur für Handler, die Schreibvorgänge ohne Revision unterstützen. Der Host kann den Beleg über die vom SDK verwaltete ID `actionId` abrufen. MCP-Clients erhalten diese ID nicht. Darf der Server jede angebotene Änderung sofort ausführen, setzen Sie bei der Registrierung `preview: false` und lassen Sie `approve` weg. Behalten Sie die Factory für den zugriffsbeschränkten Speicher bei, um Schreibvorgänge nachzuverfolgen. Clients können diese Option nicht über Toolargumente setzen.

## createMcpServer

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `name` | string | Ja | — | Servername. |
| `version` | string | Ja | — | Serverversion. |
| `title` | string | Nein | — | Anzeigename des Servers. |
| `description` | string | Nein | — | Beschreiben Sie das Angebot des Servers. |
| `icons` | Liste von `Icon` | Nein | — | Jedes Symbol erfordert `src` und kann `mimeType`, `sizes` und `theme` enthalten. |
| `websiteUrl` | string | Nein | — | Website des Servers, als `websiteUrl` verfügbar. |
| `tools` | Zuordnung benannter Tools | Ja | — | `enabled` für jedes Tool setzen. |
| `instructions` | string | Nein | — | Erklären Sie Clients, wie sie den Server verwenden. |
| `toolOptions` | Zuordnung nach Tool-Namen | Nein | — | Passen Sie an, wie der Client das Tool sieht und wie es Eingaben anfordert. |
| `configure` | Funktion | Nein | — | Registrieren Sie Ressourcen, Prompts und Vervollständigungen beim offiziellen `McpServer`. |
| `extensions` | Liste | Nein | — | Installieren Sie Erweiterungen aus dem offiziellen SDK. |
| `subscriptions` | Ereignisbus | Nein | — | Senden Sie Änderungen über einen gemeinsamen Bus an abonnierte Clients. |
| `cacheHints` | Zuordnung nach Methode | Nein | — | Geben Sie Hinweise zu Aktualität und Freigabe für zwischenspeicherbare Ergebnisse. |
| `requestStateKey` | `Uint8Array` oder Zeichenkette | Nein | Zufällig pro Serverinstanz | Verwenden Sie für Replikate, die dieselbe Eingabeanforderung bearbeiten, ein gemeinsames Geheimnis. |
| `streaming` | Boolescher Wert | Nein | `false` | Setzen Sie `true` für Zwischenmeldungen über SSE mit MCP 2026-07-28. Einfache Aufrufe können JSON zurückgeben. Standardmäßig wird nur das Endergebnis gesendet. Abonnements verwenden immer SSE. |
| `logger` | [Logger](logging.md) | Nein | Keine | Aufrufe und Runden protokollieren. |
| `storage` | Funktion | Wenn ein Tool `preview` definiert | Keine | Ordnen Sie den aktuellen Kontext einem [Thread-Speicher](../typescript/storage.md) zu. |
| `preview` | Boolescher Wert | Nein | `true` | Freigaberichtlinie des Hosts. |
| `approve` | Funktion | Aktionen mit Vorschau | Keine | Erhält einen offenen Vorschlag einschließlich `threadId` und `context`. Geben Sie direkt oder asynchron einen booleschen Wert zurück. Bei sofortigen Schreibvorgängen weglassen. |

Die Felder von `name` bis `websiteUrl` identifizieren den Server. MCP-Clients der Version 2026-07-28 erhalten sie in `_meta["io.modelcontextprotocol/serverInfo"]`. Clients mit dem früheren Initialisierungshandshake erhalten `serverInfo` im Ergebnis von `initialize`.

Ein Client, der bei fester Protokollversion [die Erkennung überspringt](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle), benötigt die Fähigkeiten und Anweisungen des Servers aus dem Cache oder muss sie mit `server/discover` abrufen. Die Serveridentität in den Antwortmetadaten enthält sie nicht.

## Ein Tool für MCP anpassen

Übergeben Sie `toolOptions` zusammen mit `tools`. Verwenden Sie den registrierten Namen als Schlüssel.

```ts
const toolOptions = {
  tables: {
    title: 'Available tables',
    annotations: { openWorldHint: false },
  },
}
```

- `title`, `icons`, `annotations` und `_meta` beschreiben das Tool in `tools/list`. Agent Inside leitet `readOnlyHint` vom Tool ab und lehnt widersprüchliche Werte ab. Annotationen gewähren nie Zugriff.
- `requestInput` erhält vor der Ausführung `mcpReq` vom offiziellen SDK. Geben Sie `InputRequiredResult` zurück, um Stammverzeichnisse, Sampling oder Eingaben anzufordern. Mit `undefined` fahren Sie fort. Vertrauen Sie weder Antworten noch zurückgesendetem Zustand. Nur der Callback `approve` des Hosts kann eine offene Änderung freigeben.
- `content` erhält eine Kopie des validierten Ergebnisses. Geben Sie MCP-Inhaltsblöcke wie Text, Bilder, Audio, Ressourcenlinks oder eingebettete Ressourcen zurück. Das ursprüngliche Ergebnis bleibt als `structuredContent` verfügbar. Bei einer Ausnahme beim Rendern erhält der Client den standardmäßigen JSON-Text und das Ergebnis der Operation.

## Anfragezustand schützen

Bei [mehrstufigen Anfragen](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr), die den Handler über `handle()` erreichen, signiert Agent Inside ausgehende `requestState` automatisch und prüft sie bei der Rückkehr. Lesen Sie in `requestInput` den geprüften Wert mit `req.requestState()`. Clients können den signierten Zustand lesen. Halten Sie daher Geheimnisse daraus fern. Prüfen Sie Identität und Zugriff des Aufrufers in jeder Runde erneut.

Der Zustand läuft nach 10 Minuten ab. Änderungen an Wert, Ziel oder Argument führen vor der Tool-Ausführung zu `-32602`. Verwenden Sie über Neustarts und Replikate hinweg denselben Servernamen und dasselbe Geheimnis in `requestStateKey` (mindestens 32 zufällige Bytes). Die SDKs nutzen verschiedene Übertragungsformate. Leiten Sie daher alle Runden an dieselbe Sprachimplementierung.

Zwei Wege umgehen diesen automatischen Schutz.

- `register()` fügt dem `McpServer` des Hosts Tools ohne Schutz des Anfragezustands hinzu. Der Host muss `requestState.verify` konfigurieren und den ausgehenden Zustand mit dem passenden Codec signieren. Die Einstellung `requestStateKey` für `createMcpServer()` hat keine Auswirkung auf den Server des Hosts.
- Die Middleware von Erweiterungen, die über `ctx.use()` registriert wurden, läuft vor der Prüfung. Antwortet sie ohne Aufruf von `next()`, muss die Erweiterung jedes genutzte eingehende `requestState` prüfen und jeden zurückgegebenen Zustand signieren.

## Serverfunktionen hinzufügen

Das SDK ruft `configure` auf jedem von `handle()` neu erstellten Server sowie beim Aufruf von `register()` auf. Registrieren Sie nur für den Aufrufer zugängliche Funktionen. Die Prüfungen von `enabled` für Agent Inside-Tools gelten nicht für selbst registrierte Ressourcen oder Prompts.

Verwenden Sie `configure` für die offiziellen übergeordneten Registrierungsmethoden von `McpServer`. Erweiterungen können auch native Tools über `ctx.mcp.registerTool()` registrieren. Prüfen Sie den Zugriff auf diese Tools selbst.

Übergeben Sie für Änderungsmeldungen eine Instanz von `InMemoryServerEventBus` an `subscriptions` und veröffentlichen Sie Ereignisse darüber. Beschränken Sie den Bus auf Aufrufer, die dieselben Ereignisse sehen dürfen. Achten Sie bei `cacheHints` darauf, aufruferspezifische Ergebnisse vertraulich zu behandeln.

Der HTTP-Adapter bestätigt nur unterstützte, vom Client angeforderte Meldungstypen. Alte Verbindungen kündigen keine Abonnements an und erhalten keine Cache-Hinweise.

Die [Protokolltests](../../test/protocol.mjs) zeigen eine Speisekartenressource, einen Prompt, eine Argumentvervollständigung und ein Abonnement.

## Anfragen verarbeiten und Tools registrieren

Für Tools mit Berechtigungsprüfung geben Sie `context` im zweiten Argument beider Methoden an. Authentifizieren Sie den Nutzer bei jeder Anfrage an `handle()`. Die Methode `register()` entscheidet bei der Registrierung, welche Tools verfügbar sind. Registrieren Sie sie erneut, wenn Nutzer oder Berechtigungsbereich wechseln.

| Methode | Erforderliches Argument | Rückgabewert |
| --- | --- | --- |
| `handle(request, { context })` | Fetch `request` | `Promise<Response>` |
| `register(server, { context })` | Vorhandener MCP-`server` | Registrierter `McpServer` |

Weitere Eingaben erfordern sowohl für `handle()` als auch für `register()` mindestens MCP 2026-07-28. Fordert `requestInput` eine Eingabe von einem älteren Client an, gibt das Tool `isError: true` ohne Clientkontakt oder Ausführung zurück. Moderne Clients ohne die angeforderte Fähigkeit erhalten den JSON-RPC-Fehler `-32021`.

- [TypeScript-Referenz](@agent-inside.mcp.md#createmcpserver)
- [Registrierungstests](../../test/mcp-read.mjs)
