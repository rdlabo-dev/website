---
title: "Einführung"
sourceRevision: c5be282599eee63322ae9a7232e2c3f3829c3fb9f8d279b86fed96ea04c1229f
---

**Ein KI-Agent direkt in Ihrer App.**

Nutzer können die ihnen vertraute App mit eigenen Worten bedienen. Sie sehen, was sich ändern wird, und entscheiden, ob sie fortfahren möchten.

Agent Inside ist eine Bibliothek für KI-Agenten in TypeScript und Python. Definieren Sie Ihre bestehenden Funktionen einmal als Tools und nutzen Sie deren Geschäftslogik und Berechtigungen gemeinsam für den Chat in der App und für MCP-Server.

[Playground ausprobieren](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Dieses Repository entstand 2018 als [Serverless NestJS](examples/typescript/serverless-nestjs/). Seit 2026 wird hier Agent Inside entwickelt.

## Einmal definieren, auf drei Arten nutzen

Dieselbe Funktion `tables` funktioniert in Ihrer **App**, im **Chat** und über **MCP**. Nur das Chatbeispiel erfordert ein konfiguriertes `model`.

### TypeScript

**1. Rufen Sie `tables` direkt in Ihrer App auf**

<!-- quickstart js -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. Lassen Sie Ihren Chatagenten `tables` aufrufen**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?')
```

**3. Bieten Sie `tables` über Ihren MCP-Server an**

```js
import { createMcpServer } from '@agent-inside/mcp'

const mcp = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[TypeScript-Schnellstart](docs/typescript/README.md)

### Python

**1. Rufen Sie `tables` direkt in Ihrer App auf**

<!-- quickstart python -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4)))  # 19:00, 20:00
```

**2. Lassen Sie Ihren Chatagenten `tables` aufrufen**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?")
```

**3. Bieten Sie `tables` über Ihren MCP-Server an**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Python-Schnellstart](docs/python/README.md)

[Definieren Sie für Änderungen eine Aktion](docs/guides/approval.md). Ändern sich die Bedingungen vor der Freigabe, fragt Agent Inside erneut nach. [Testen Sie die erneute Freigabe im Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) ohne API-Schlüssel.

## Warum Agent Inside?

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| Agentenschleife | ✅ | — | ✅ | ✅ |
| Textstreaming in Echtzeit | ✅ | — | ✅ | — |
| MCP-Unterstützung | Client | Client und Server | Client und Server | Server |
| Gemeinsame Toolberechtigungen für Chat und MCP | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| Absichtsprüfung durch ein Modell vor Toolaufrufen im Chat | — | — | — | ✅ |
| Integrierte Toolfreigabe | [Chat](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | Chat | Formular, Chat, MCP |
| Erneute Freigabe bei geänderter Vorschau | — | — | — | ✅ |
| Lizenz | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **Hinweis** Einige Beiträge zum MCP SDK unterliegen weiterhin der MIT-Lizenz. Die feingranulare Autorisierung (FGA) von Mastra erfordert im Produktivbetrieb eine Lizenz der Enterprise Edition (EE).
