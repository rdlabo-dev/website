---
title: "Einführung"
sourceRevision: 0161449c64e289e5d39fdd665e15407a673ddf6173f1661a1deaaa91ce222149
---

**Ein KI-Agent direkt in Ihrer App.**

Nutzer können die ihnen vertraute App mit eigenen Worten bedienen. Sie sehen, was sich ändern wird, und entscheiden, ob sie fortfahren möchten.

Agent Inside ist eine Bibliothek für KI-Agenten in TypeScript und Python. Definieren Sie Ihre bestehenden Funktionen einmal als Tools und nutzen Sie deren Geschäftslogik und Berechtigungen gemeinsam für den Chat in der App und für MCP-Server.

[Playground ausprobieren](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Dieses Repository entstand 2018 als [Serverless NestJS](examples/typescript/serverless-nestjs/). Seit 2026 wird hier Agent Inside entwickelt.

## Warum Agent Inside?

| TypeScript-Funktion | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | **Agent Inside** |
| --- | :---: | :---: | :---: |
| Agentenschleife | ✅ | — | ✅ |
| MCP-Server | — | ✅ | ✅ |
| Freigabe durch einen Menschen im Chat | ✅ | — | ✅ |
| Prüfung durch ein Modell vor lokalen Toolaufrufen im Chat | — | — | ✅ |
| Gemeinsame Berechtigungen für Chat und MCP | — | — | ✅ |
| Lesetools aus Aktionsvorschauen | — | — | ✅ |
| Erneute Freigabe bei Änderungen der Vorschau | — | — | ✅ |
| MCP-Client | ✅ | ✅ | — |
| Textstreaming in Echtzeit | ✅ | — | — |

✅ SDK oder offizielles Paket · — App oder Drittanbieterbibliothek

AI SDK und MCP SDK helfen Ihnen, KI-Agenten und MCP-Server zu entwickeln. Mit Agent Inside können Sie einen KI-Agenten in Ihre bestehende App integrieren.

**„Was würde es für vier Personen kosten?“**\
**„Ändern Sie meine Buchung auf vier Personen.“**

Beide Anfragen ergeben `{ guests: 4 }`. Nur eine davon verlangt eine Änderung der Buchung.

Im Chat gleicht Agent Inside Toolaufrufe vor der Ausführung mit dem Gespräch ab. Bei einer Preisanfrage bleibt die Reservierung bei zwei Personen. Bei einem Änderungswunsch zeigt Agent Inside den Preis für vier Personen an und wartet auf die Freigabe. Ändert sich der Preis vor der Bestätigung, bittet Agent Inside erneut um Freigabe.

So können Sie sich auf die Aufgaben Ihrer Tools konzentrieren.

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
