---
title: "Einführung"
sourceRevision: b3f2d2ec75dc091371f0c62a5af2099e8552a832e6bf39102e58852682afbe29
---

**Ein KI-Agent direkt in Ihrer App.**

Nutzer können die ihnen vertraute App mit eigenen Worten bedienen. Sie sehen, was sich ändern wird, und entscheiden, ob sie fortfahren möchten.

Agent Inside ist eine Bibliothek für KI-Agenten in TypeScript und Python. Definieren Sie Ihre bestehenden Funktionen einmal als Tools und nutzen Sie deren Geschäftslogik und Berechtigungen gemeinsam für den Chat in der App und für MCP-Server.

[Playground ausprobieren](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Dieses Repository entstand 2018 als [Serverless NestJS](examples/typescript/serverless-nestjs/). Seit 2026 wird hier Agent Inside entwickelt.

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

Ihre App definiert die Geschäftslogik. Agent Inside kümmert sich um den Agenten.

Nehmen wir eine App für Tischreservierungen.

„Was würde es für vier Personen kosten?“\
„Ändern Sie meine Buchung auf vier Personen.“

Beide Anfragen können `{ guests: 4 }` ergeben. Registrieren Sie einen Lesezugriff für Preisabfragen und eine Aktion für Änderungen. Beide nutzen dieselbe Preisfunktion. Im Chat gleicht Agent Inside den vorgeschlagenen Toolaufruf mit dem Gespräch ab. Standardmäßig wartet die Aktion vor der Buchungsänderung auf die Freigabe.

Stimmt der Gast 200 $ zu, fordert Agent Inside von der App eine erneute Vorschau der Änderung an. Veranschlagt die App jetzt 220 $, lässt Agent Inside die Buchung unverändert und verlangt eine [erneute Freigabe](docs/guides/approval.md).
[Probieren Sie die Buchungsänderung](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) ohne API-Schlüssel aus. Wählen Sie **Genehmigen**, um die Preisänderung zu simulieren. Erst **Genehmigen $220** ändert die Demobuchung.

## Einmal definieren, auf drei Arten nutzen

[Probieren Sie den Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) ohne API-Schlüssel aus. Wählen Sie in **Restaurant** die Option **5 Gäste**, um zu sehen, wie sich die Verfügbarkeit ändert. Wechseln Sie zu **MCP**, um die Ein- und Ausgaben desselben Tools zu untersuchen.

### TypeScript

```js
import { tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});

export const tools = { tables };
```

**Direkt aufrufen**

```js
await tools.tables({ guests: 4 });
```

**Vom Agenten aufrufen lassen**

```js
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools });
await agent.run('A table for four tonight?');
```

**Über MCP bereitstellen**

```js
import { createMcpServer } from '@agent-inside/mcp';

export const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
```

[TypeScript-Schnellstart](docs/typescript/README.md)

### Python

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)

tools = [tables]
```

**Direkt aufrufen**

```python
tables(4)
```

**Vom Agenten aufrufen lassen**

```python
from agent_inside import Agent

agent = Agent(model, tools=tools)
await agent.run("A table for four tonight?")
```

**Über MCP bereitstellen**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1.0.0", tools=tools, allowed_hosts=["booking.example.com"],
)
```

[Python-Schnellstart](docs/python/README.md)
