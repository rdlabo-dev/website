---
title: "MCP-Server · TypeScript"
sourceRevision: b3bdce93d60e4f4d3948469318507466cef02033f326d8d561681f699a8636d3
---

Ein MCP-Client kann das [Tool `tables`](README.md#read) ohne Umweg über Ihren Chat-Agenten finden und aufrufen. Der Client führt seine eigene Schleife aus. Der Server benötigt kein Modell.

```sh
npm install @agent-inside/mcp@0.3.0
```

## createMcpServer

Übergeben Sie die Tools, die Sie bereitstellen möchten. Die öffentliche Abfrage `tables` setzt `enabled: true`. Ohne `enabled` schlägt die Registrierung fehl.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

### async server.handle()

Leiten Sie in einer vorhandenen Hono-App die öffentliche Abfrage an den Fetch-Handler weiter.

```ts
app.all('/mcp', c => server.handle(c.req.raw))
```

Übergeben Sie bei privaten Tools `server.handle(c.req.raw, { context })` mit den Berechtigungen des authentifizierten Aufrufers. Zur Prüfung des Aufrufers siehe [MCP-Autorisierung](../guides/authorization.md).

### Was der Client sieht

Beim Auflisten der Tools sieht der Client `tables` mit dem ganzzahligen Argument `guests`. In der Beispielabfrage ergibt ein Aufruf mit `{"guests": 6}` genau eine Uhrzeit, `20:00`. Ein Client, der MCP 2026-07-28 aushandelt, erhält `["20:00"]` als strukturierten Inhalt. Ältere Clients erhalten `{"result":["20:00"]}`.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden der Transportschicht. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```ts
server.register(existingMcpServer, { context })
```

Verwenden Sie einen SDK-Server pro autorisiertem Bereich. Bei der Registrierung werden die sichtbaren Tools ausgewählt. Jeder Aufruf prüft den Zugriff erneut. Erstellen Sie den Server bei Änderungen des Bereichs neu. Wählen Sie andere Namen als die der nativen Tools des Hosts.

## Änderung im Host freigeben

Verwenden Sie für MCP und Wiederherstellung dieselben [Buchungstools](drafts.md#define-an-action), denselben Speicher und dieselbe Version. Lassen Sie die Bestätigungsansicht die Thread-ID speichern, bevor sie auf den authentifizierten Nutzer wartet.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

### Eine verlorene Antwort wiederherstellen

Wiederholen Sie `tools/call` nach einem Verbindungsabbruch nicht. Öffnen Sie den gespeicherten Thread erneut mit derselben Konfiguration und dem aktuellen Kontext des Eigentümers.

```ts
import { createAgent } from '@agent-inside/core'

const actions = createAgent({ tools, storage, version })
const result = await actions.thread({ id: threadId }).restore({ context })
```

Steht die Entscheidung noch aus, zeigen Sie das Angebot erneut an. Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../concepts/recovery.md#restore-the-operation).

[TypeScript-Referenz](../api/@agent-inside.mcp.md#createmcpserver) · [Registrierungstests](../../test/mcp-read.mjs)
