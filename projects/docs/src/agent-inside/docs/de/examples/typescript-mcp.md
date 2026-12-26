---
title: "MCP-Server und -Client (TypeScript)"
sourceRevision: 9cd5444b3a44bd7cee95aa9d42ea764722ee65f1816d55f3f025e1aaffb5018c
---

## Lokalen Server starten

Stellen Sie die Funktion `tables` aus dem [Schnellstart](../typescript/README.md#3-expose-the-tool-over-mcp) auf einem lokalen MCP-Server bereit und rufen Sie sie direkt vom Client aus auf. Das geht ohne Modell oder API-Schlüssel.

Haben Sie `server` im Schnellstart bereits erstellt, fahren Sie mit [lokalen Anfragen](#accept-local-requests) fort. Nutzen Sie für eine neue Datei die folgenden Pakete und den Code.

```sh
npm install @agent-inside/core @agent-inside/mcp zod
```

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

### Lokale Anfragen annehmen

Installieren Sie `@hono/node-server` für den Empfang von HTTP-Anfragen in Node.js.

```sh
npm install @hono/node-server
```

```ts
import { serve } from '@hono/node-server'

serve({ hostname: '127.0.0.1', port: 8000, fetch: request => server.handle(request) })
```

Speichern Sie die Datei als `server.ts`. Führen Sie `node server.ts` mit einer Node.js-Version aus, die TypeScript direkt unterstützt. Der Server lauscht lokal an Port 8000.

## Tool aufrufen

Verbinden Sie sich mit `http://127.0.0.1:8000/mcp` über einen MCP-Client mit Streamable HTTP. Prüfen Sie, ob `tools/list` den Eintrag `tables` enthält, und testen Sie diese Eingaben mit `tools/call`.

| Argumente | Verfügbare Zeiten |
| --- | --- |
| `{"guests": 4}` | `["19:00", "20:00"]` |
| `{"guests": 6}` | `["20:00"]` |
| `{"guests": 7}` | `[]` |

Die Tabelle zeigt das Array verfügbarer Zeiten. Zeigt Ihr Client eine Antwort wie `{ "result": [...] }`, prüfen Sie das Feld `result`.

[Prüfen Sie für private Daten die Zugriffsrechte](../typescript/tools.md#3-control-access-with-enabled) bei jeder Anfrage.

## Tools zu einem vorhandenen Server hinzufügen

Betreiben Sie bereits einen MCP-Server, rufen Sie vor dem Verbindungsaufbau `server.register()` mit Ihrer bestehenden Instanz von `McpServer` auf, hier `existingMcpServer`. Der Host verwaltet Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```ts
server.register(existingMcpServer)
```

Registrieren Sie Tools separat je Berechtigungsbereich. Die Registrierung bestimmt die sichtbaren Tools, jeder Aufruf prüft erneut die Rechte. Registrieren Sie bei geändertem Bereich neu. Vermeiden Sie Namenskonflikte mit integrierten Hosttools. Die Speicher-Factory für Aktionen erhält denselben vertrauenswürdigen Kontext.

## Anfragen authentifizieren

[Konfigurieren Sie auf einem privaten Server OAuth zur Prüfung des Aufrufers](../typescript/authorization.md#protect-the-mcp-server-with-oauth) und lassen Sie den Buchungsdienst den Inhaber prüfen.

## Änderungen im Host freigeben

Bei [einem freigabepflichtigen Tool](../typescript/approval.md#request-approval-over-mcp) speichert der Host vor Anzeige der Bestätigung diese Werte für Nutzer und Buchung.

| Zu speichernder Wert | Verwendung bei ausbleibender Antwort |
| --- | --- |
| `toolId` und `version` des Servers | Vorgang mit ursprünglichem Toolvertrag wiederherstellen |
| `threadId` | Ursprünglichen Vorgang aus dem Speicher für Nutzer und Buchung abrufen |
| `actionId` | Ausführungsergebnis dem angezeigten Vorschlag zuordnen |

### Verlorene Antwort wiederherstellen

Ein erneutes Senden von `tools/call` könnte einen weiteren Vorschlag für dieselbe Buchung erzeugen. Prüfen Sie Identität und Buchungszugriff erneut und stellen Sie den ursprünglichen Vorgang anhand der gespeicherten Thread-ID wieder her.

- Bei offener Freigabe [öffnen Sie den letzten Vorschlag und bitten um eine Entscheidung](../typescript/approval.md#request-approval-again-when-the-terms-change).
- Prüfen Sie bei ausgeführtem Vorgang die Vorschlags-ID und zeigen Sie den passenden Beleg an.
- Warten Sie bei unbekanntem Ergebnis oder abweichenden IDs mit einem neuen Versuch und fragen Sie den Buchungsdienst mit der ursprünglichen Vorschlags-ID ab.

[MCP-Servereigenschaften und Zugriffsregeln](../reference/typescript-mcp.md)
