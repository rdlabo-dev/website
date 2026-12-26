---
title: "Schnellstart (TypeScript)"
sourceRevision: 7e177a658db71d3dcfed5bdb81b735f3a045506b67c3805275d2f2a247858c27
---

Definieren Sie `tables` einmal für die Frage „Haben Sie heute Abend Platz für vier?“ und verwenden Sie das Tool in Ihrer App, im Chat und über MCP.

## Installation

<!-- text=readme-dependencies -->
Installieren Sie Agent Inside und Zod.

```sh id=quickstart-install-core
npm install @agent-inside/core zod
```

## Tool definieren

Definieren Sie mit `tool()` die Funktion `tables`, die für eine bestimmte Gästezahl die heute Abend verfügbaren Zeiten liefert.

```ts id=quickstart-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

## Tool verwenden
### 1. Tool direkt aufrufen

Fragen Sie mit `tables` die verfügbaren Zeiten für vier Gäste ab.

```ts id=quickstart-call-tables
const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

### 2. Tool im Chat verwenden

Übergeben Sie ein OpenAI-Modell und `tables` an `createAgent()`, um dieselbe Frage im Chat zu stellen. Ihr Anbieter kann Modellaufrufe berechnen.

```sh id=quickstart-install-openai
npm install @ai-sdk/openai
```

[Erstellen Sie einen OpenAI-API-Schlüssel](https://platform.openai.com/api-keys) und setzen Sie die Umgebungsvariable `OPENAI_API_KEY`.

```sh
export OPENAI_API_KEY='your-api-key'
```

<!-- text=readme-api-key -->
Die Funktion `openai()` liest den Schlüssel automatisch aus dieser Variablen.

```ts id=quickstart-chat
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { tables } })
const reply = await agent.run('Can you seat four tonight?', { storage })
if (reply.status === 'completed') {
  console.log(reply.output)
}
```

Beispielantwort

> Wir haben Tische um 19 und 20 Uhr.

### 3. Tool über MCP anbieten

Übergeben Sie `tables` an `createMcpServer()`, damit externe KI-Apps mit MCP-Unterstützung die Verfügbarkeit abfragen können. Der Server benötigt weder Modell noch API-Schlüssel.

```sh id=quickstart-install-mcp
npm install @agent-inside/mcp
```

```ts id=quickstart-mcp-server
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

<!-- text=readme-serve-mcp -->
Binden Sie den Handler `request => server.handle(request)` unter `/mcp` ein. [Rufen Sie das Tool von einem MCP-Client aus auf](../examples/typescript-mcp.md#call-the-tool) und prüfen Sie, ob Sie für vier Personen `19:00` und `20:00` erhalten.

## Zusammenfassung

Ihre App, der Chatagent und der MCP-Server rufen dieselbe Funktion `tables` auf. Änderungen der Verfügbarkeitsregeln nehmen Sie an einer einzigen Stelle vor.

### Weitere Informationen

| Ziel | Leitfaden |
| --- | --- |
| Vorhandene Funktionen nutzen und Zugriff je Nutzer steuern | [Tools](tools.md) |
| KI-Chat in Ihre App integrieren | [Agenten](agent.md) |
| Gesprächsverlauf und Ausführungszustand in einer Datenbank speichern | [Speicher](storage.md) |
| Vor der Toolausführung eine Freigabe anfordern | [Freigabe](approval.md) |
| Zugriff auf Ihren MCP-Server steuern | [MCP-Authentifizierung und -Autorisierung](authorization.md) |
