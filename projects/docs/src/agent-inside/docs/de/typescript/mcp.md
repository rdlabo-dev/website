---
title: "MCP-Server · TypeScript"
sourceRevision: ecebbfd26db7382e271c401ce9043bec97ab116b307cd6457d68d4a1725478f1
---

Starten Sie einen lokalen Server mit einer öffentlichen Abfrage. Der MCP-Client führt seine eigene Schleife aus, sodass Sie weder ein Modell noch einen API-Schlüssel benötigen.

```sh
npm install @agent-inside/core @agent-inside/mcp zod @hono/node-server
```

## createMcpServer

Speichern Sie den Code als `server.mjs` (Node.js 24). MCP erfordert eine ausdrückliche Einstellung für `enabled`.

```js
import { tool } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'
import { serve } from '@hono/node-server'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
serve({
  hostname: '127.0.0.1', port: 8000,
  fetch: request => new URL(request.url).pathname === '/mcp'
    ? server.handle(request) : new Response(null, { status: 404 }),
})
```

```sh
node server.mjs
```

### Was der Client sieht

Rufen Sie in einem anderen Terminal `tables` für sechs Gäste auf. Das einzige erwartete Ergebnis ist `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Verbinden Sie sich in einem Streamable HTTP-Client mit `http://127.0.0.1:8000/mcp` und listen Sie die Tools auf. MCP 2026-07-28 gibt für diesen Aufruf `["20:00"]` als strukturierten Inhalt zurück. Ältere Clients und die obige Anfrage erhalten `{"result":["20:00"]}`.

### async server.handle()

Ersetzen Sie in einer vorhandenen Hono-App `serve(...)` durch `app.all('/mcp', c => server.handle(c.req.raw))`.

## Berechtigungen für mehrere Aufrufer gemeinsam nutzen

Verwenden Sie in Ihrer TypeScript-App `tool`, `z` und `createMcpServer` von oben weiter. Der Chataufruf verwendet Ihr konfiguriertes Modell und kann Kosten verursachen. Der Gast im Beispiel kann die Buchung für 19:00 Uhr einsehen. Ermitteln Sie in Ihrer App den Gast anhand der [authentifizierten Anfrage](../guides/authorization.md) und prüfen Sie die Berechtigung im Dienst erneut.

```ts
import { createAgent } from '@agent-inside/core'

type Guest = { canView: boolean; time: string }
const booking = tool({
  enabled: (guest: Guest) => guest.canView,
  description: 'Read my booking time',
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

const tools = { booking }
const guest = { canView: true, time: '19:00' }
const time = await booking({}, { context: guest })

const agent = createAgent({ model, tools })
const reply = await agent.run('When is my booking?', { context: guest })

const privateServer = createMcpServer({ name: 'venue', version: '1', tools })
function handle(request: Request, guest: Guest) {
  return privateServer.handle(request, { context: guest })
}
```

Übergeben Sie bei jeder MCP-Anfrage den aktuellen Gast an `handle`.

Wird der Zugriff verweigert, schlägt der direkte Aufruf fehl und das Tool bleibt in Chat und MCP verborgen.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden der Transportschicht. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung, Ressourcen und Prompts.

```ts
server.register(existingMcpServer)
```

Übergeben Sie für private Tools `{ context }` als zweites Argument und verwenden Sie eine Registrierung pro Berechtigungsbereich. Die Registrierung wählt sichtbare Tools aus und jeder Aufruf prüft den Zugriff erneut. Erstellen Sie die Registrierung bei Bereichsänderungen neu. Wählen Sie andere Namen als die nativen Hosttools. Bei Aktionen erhält die Speicher-Factory denselben vertrauenswürdigen Kontext.

## Änderung im Host freigeben

Verwenden Sie für MCP und Wiederherstellung dieselben [Buchungstools](approval.md#define-an-action), denselben eingeschränkten Speicher und dieselbe Version. Die Bestätigungsoberfläche muss Tool-ID, Version, Thread-ID und angezeigte Aktions-ID speichern, bevor sie auf den authentifizierten Nutzer wartet. `storageFor(context)` ist der auf authentifizierten Eigentümer und Ressource beschränkte App-Adapter.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, version,
  storage: storageFor,
  async approve({ context, ...offer }) {
    return await confirmInApp(context, offer.threadId, offer.actionId, offer)
  },
})
```

Dürfen alle vom Server angebotenen Änderungen sofort ausgeführt werden, setzen Sie bei der Registrierung `preview: false` und lassen Sie `approve` weg. Behalten Sie die eingeschränkte Speicher-Factory zur Nachverfolgung von Schreibvorgängen bei. Clients können diese Option nicht über Toolargumente setzen.

Ändern sich während der Freigabe die Bedingungen, bittet MCP den Nutzer, die neuen Bedingungen in der App zu prüfen.
Die ursprüngliche Entscheidung gilt nicht für das neue Angebot. Das SDK ruft den Freigabe-Callback nur einmal pro Anfrage auf.
Öffnen Sie wie unten den gespeicherten Thread erneut, zeigen Sie das neueste Angebot und [bitten Sie um eine neue Entscheidung](approval.md)
mit der neuen Aktions-ID. Wiederholen Sie `tools/call` nicht.

### Eine verlorene Antwort wiederherstellen

Beschränken Sie den Speicher des MCP-Servers auf den authentifizierten Eigentümer und die Ressource. Verwenden Sie denselben Bereich zur Wiederherstellung. Wiederholen Sie nach Verbindungsabbruch `tools/call` nicht. Öffnen Sie den gespeicherten Thread mit derselben Konfiguration und aktuellem Eigentümerkontext erneut.

```ts
const access = { context, storage: storageFor(context), version }
const result = await tools.update.restore(threadId, access)
```

Zeigen Sie ein offenes Angebot erneut an. Verwenden Sie bei ausdrücklicher Freigabe `await tools.update({ approve: result.actionId, ...access })`. Bei unklarem Ergebnis [prüfen Sie den ursprünglichen Vorgang](../guides/recovery.md#restore-the-operation).

[TypeScript-Referenz](../reference/@agent-inside.mcp.md#createmcpserver) · [Registrierungstests](../../test/mcp-read.mjs)
