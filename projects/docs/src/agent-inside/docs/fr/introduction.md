---
title: "Introduction"
sourceRevision: c5be282599eee63322ae9a7232e2c3f3829c3fb9f8d279b86fed96ea04c1229f
---

**Un agent IA intégré à votre application.**

Les utilisateurs peuvent piloter l’application qu’ils connaissent déjà avec leurs propres mots. Ils voient ce qui va changer et décident s’ils souhaitent poursuivre.

Agent Inside est une bibliothèque d’agents IA pour TypeScript et Python. Définissez une seule fois vos fonctions existantes comme outils pour partager leur logique métier et leurs droits d’accès entre le chat intégré et les serveurs MCP.

[Essayer le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Créé en 2018 pour [Serverless NestJS](examples/typescript/serverless-nestjs/), ce dépôt accueille Agent Inside depuis 2026.

## Une seule définition, trois usages

La même fonction `tables` s’utilise dans votre **application**, dans le **chat** et via **MCP**. Seul l’exemple du chat requiert un `model` configuré.

### TypeScript

**1. Appelez `tables` directement dans votre application**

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

**2. Laissez votre agent de chat appeler `tables`**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?')
```

**3. Exposez `tables` via votre serveur MCP**

```js
import { createMcpServer } from '@agent-inside/mcp'

const mcp = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[Démarrage rapide avec TypeScript](docs/typescript/README.md)

### Python

**1. Appelez `tables` directement dans votre application**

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

**2. Laissez votre agent de chat appeler `tables`**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?")
```

**3. Exposez `tables` via votre serveur MCP**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Démarrage rapide avec Python](docs/python/README.md)

Pour les modifications, [définissez une action](docs/guides/approval.md). Si les conditions changent avant l’approbation, Agent Inside la redemande. [Essayez la nouvelle approbation dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) sans clé d’API.

## Pourquoi choisir Agent Inside ?

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| Boucle de l’agent | ✅ | — | ✅ | ✅ |
| Diffusion du texte en temps réel | ✅ | — | ✅ | — |
| Prise en charge de MCP | Client | Client et serveur | Client et serveur | Serveur |
| Autorisations des outils communes au chat et à MCP | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| Vérification de l’intention par un modèle avant les appels d’outils du chat | — | — | — | ✅ |
| Approbation intégrée des outils | [Chat](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | Chat | Formulaire, chat, MCP |
| Nouvelle approbation en cas de modification de l’aperçu | — | — | — | ✅ |
| Licence | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **Remarque** Certaines contributions au SDK MCP restent sous licence MIT. En production, les autorisations granulaires (FGA) de Mastra nécessitent une licence Enterprise Edition (EE).
