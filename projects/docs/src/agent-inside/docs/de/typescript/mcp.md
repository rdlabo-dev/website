---
title: "MCP-Server · TypeScript"
sourceRevision: 5ec25a7eb88813edd5d00c3db0ed2ff90c6844216eb37503e9bfb2fa37d776cc
---

Stellen Sie einem MCP-Client [aktivierte Tools](README.md#context-and-permissions) bereit. Der Client führt seine eigene Schleife aus. Der Server benötigt kein Modell.

`npm install @agent-inside/mcp@0.3.0`

## createMcpServer

Binden Sie für das öffentliche Tool `tables` Ihrer App `server.handle` als Fetch-Handler ein.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[Authentifizieren Sie Anfragen](../guides/authorization.md) und übergeben Sie für private Tools aktuellen Kontext mit `server.handle(request, { context })`.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden eines Transports. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung sowie Ressourcen und Prompts.

Rufen Sie `server.register(existingMcpServer, { context })` am von `createMcpServer` zurückgegebenen Adapter auf. Verwenden Sie pro autorisiertem Bereich einen SDK-Server. Sichtbare Tools werden bei der Registrierung ausgewählt und der Zugriff bei Verwendung erneut geprüft. Erstellen Sie den Server bei Bereichsänderungen neu. Vermeiden Sie Namenskonflikte mit nativen Tools.

Siehe [Registrierungstests](../../test/mcp-read.mjs).

## Änderung im Host freigeben

Zeichnen Sie die Thread-ID auf, bevor Sie den Benutzer fragen. Teilen Sie [Buchungstools](drafts.md#from-a-question-to-a-confirmed-change), Speicher und Version mit dem Agenten, der Änderungen wiederherstellt.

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

Vermeiden Sie nach einem Verbindungsabbruch einen zweiten Tool-Aufruf. Rufen Sie zur Wiederherstellung `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` mit demselben autorisierten Eigentümer auf.

[Freigabe und Wiederherstellung im Host](../concepts/approval.md#mcp) · [TypeScript-Referenz](../api/@agent-inside.mcp.md#createmcpserver)
