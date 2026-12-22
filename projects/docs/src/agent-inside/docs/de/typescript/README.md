---
title: "Einstieg in TypeScript"
sourceRevision: 82e9d7eff84a7d95eed5853b49358d66f63c56bfe96dbc89b355ccdd56caa86c
---

Berechnen Sie den Preis eines Abendessens für vier. Verwenden Sie `total` anschließend im Chat oder über MCP.

## Eigene Funktion einbinden

Installieren Sie für dieses Beispiel mit Node.js 24 das Core-Paket und Zod. Speichern Sie den Code als `lookup.mjs` und führen Sie `node lookup.mjs` aus.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const price = guests => guests * 5000
const total = tool({
  description: 'Dinner price in yen',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.int(),
  execute: ({ guests }) => price(guests),
})
console.log(await total({ guests: 4 }))
```

Die Ausgabe ist **20000**. Ihre App kann dieses [Lesetool](../concepts/tools.md) ohne Modell aufrufen.

## Im Chat fragen

[Probieren Sie den Chat im Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) mit dem simulierten Modell aus. Sie benötigen keinen API-Schlüssel.

Für ein kostenpflichtiges Modell setzen Sie `OPENAI_API_KEY` auf Ihrem Server und hängen dieses Beispiel an die Datei mit der Abfrage an.

`npm install @ai-sdk/openai@4`

```js
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { total } })
const reply = await agent.run('What would dinner for four cost in yen?')
if (reply.finishReason !== 'completed') throw new Error(reply.finishReason)
console.log(reply.text)
```

Führen Sie die Datei erneut aus. Die Antwort sollte 20.000 ¥ nennen. Das Modell wählt den Wortlaut. Beginnen Sie für Folgefragen mit `const thread = agent.thread()` und verwenden Sie `await thread.run(question)` in jeder Runde. Siehe [Funktionsweise der Agentenschleife](../concepts/agent-loop.md). [Verwenden Sie gemeinsamen Speicher](../concepts/agent-loop.md#choose-a-conversation-lifetime), um Threads über Anfragen hinweg erneut zu öffnen.

## Dieselbe Abfrage über MCP anbieten

Beginnen Sie mit der [ursprünglichen Abfrage](#wrap-your-own-function) und lassen Sie den Chatblock weg, damit beim Laden des Servers kein kostenpflichtiger Modellaufruf startet. Fügen Sie für diesen öffentlichen Preis `enabled: true` in `tool({ ... })` ein. Private Tools benötigen eine Rechteprüfung für den authentifizierten Aufrufer. Hängen Sie die Serverkonfiguration an die Abfragedatei an.

`npm install @agent-inside/mcp@0.3.0`

```js
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'dinner', version: '1', tools: { total } })
```

Binden Sie `server.handle` als Fetch-Handler ein. [Authentifizieren Sie Anfragen](mcp.md) vor Bereitstellung des Endpunkts. Ein MCP-Client kann `total` mit `{"guests": 4}` aufrufen und erhält 20.000 ¥.

## Änderung freigeben und wiederherstellen

Beginnen Sie mit den [Buchungstools](../../test/booking.ts). [Zeigen Sie die Änderung als Vorschau, bitten Sie um Freigabe und stellen Sie verlorene Antworten wieder her](drafts.md#from-a-question-to-a-confirmed-change). Bestätigen Sie Schreibzugriffe anhand des Dienstbelegs.

## Vorhandenen Server verwenden

Binden Sie bei einer Hono-App auf Workers den Agenten in der authentifizierten Route ein. Verwenden Sie beim obigen Chatagenten `app.post('/chat', c => agent.handle(c.req.raw))`. Die Paketbedingung `workerd` wählt einen statischen Wasm-Import. Aktivieren Sie bei manueller Bündelung diese Bedingung und binden Sie das importierte `.wasm` als kompiliertes Modul ein.

Senden Sie JSON per POST. Fordern Sie `text/event-stream` für Fortschrittsereignisse an. Der Handler berücksichtigt `Accept`-Gewichtungen, verwendet standardmäßig JSON und liefert vor der Agentenausführung 406, wenn keines der Formate akzeptiert wird.

## TypeScript-Schema wiederverwenden

Direkte Tools akzeptieren [Standard Schema V1](https://standardschema.dev/)-Validatoren, auch asynchrone. Verwenden Sie für Modelltools, strukturierte Antworten und MCP ein Schema, das auch Standard JSON Schema V1 implementiert. Siehe [ArkType-Beispiel](../../test/standard.mjs). Der HTTP-Handler benötigt Zod 4.5.4 oder neuer aus der 4.x-Reihe.

Definieren Sie Tool-Argumente als Objekte. Zod-Objekte behalten die strikte Schlüsselprüfung bei. Konfigurieren Sie bei anderen Validatoren das Schema bei Bedarf so, dass es nicht deklarierte Felder ablehnt. Modellaufrufe verwenden draft-07 für Eingaben. Tool-Ergebnisse und MCP verwenden draft-2020-12. Verwenden Sie deterministische Transformationen mit darstellbarem Ausgabeschema, damit die Freigabe die ursprüngliche Eingabe erneut prüfen kann.

## Nächste Schritte

- [Änderung in einem vorhandenen Formular entwerfen, bearbeiten und freigeben](drafts.md)
- [Modellverbindungen, Dateien und typisierte Antworten](models.md)
- [MCP schützen und Änderungen freigeben](mcp.md)
- [Ergebnisse seitenweise abrufen und Gesprächsgrenzen verstehen](../../BUILD.md#paging-and-conversation-limits)
- [Chat über HTTP anbieten](../../BUILD.md#app-http-endpoint)
- [Unterschiede zum vorherigen SDK](migration.md)
