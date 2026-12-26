---
title: "Introduction"
sourceRevision: "e75d2e9ab002356126e174d5663328f111078e20485d15743902861ce3f6fc1b"
---

**Votre application a déjà tout ce qu’il faut pour un agent IA.**

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

Agent Inside transforme vos fonctions existantes en outils pour les agents IA. Ajoutez un chat IA et un serveur MCP à votre application en réutilisant votre logique métier et vos autorisations.

> Créé en 2018 pour [Serverless NestJS](examples/typescript/serverless-nestjs/), ce dépôt accueille Agent Inside depuis 2026.

## Une seule définition, trois usages

La même fonction `tables` s’utilise dans votre **application**, dans le **chat** et via **MCP**. Seul l’exemple du chat requiert un `model` configuré.

> Avec la version 0.6.1, omettez `storage` lors de la recherche directe. Conservez-le pour le chat.

### TypeScript

**1. Appelez `tables` directement dans votre application**

<!-- quickstart js -->

```js
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. Laissez votre agent de chat appeler `tables`**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?', { storage })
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
from agent_inside import memory_storage, tool

storage = memory_storage()

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4, storage=storage)))  # 19:00, 20:00
```

**2. Laissez votre agent de chat appeler `tables`**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?", storage=storage)
```

**3. Exposez `tables` via votre serveur MCP**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Démarrage rapide avec Python](docs/python/README.md)

Pour les modifications, [définissez une action](docs/typescript/approval.md). Si les conditions changent avant l’approbation, Agent Inside la redemande. [Essayez la nouvelle approbation dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) sans clé d’API.

## Pourquoi choisir Agent Inside ?

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| Boucle de l’agent | ✅ | — | ✅ | ✅ |
| Diffusion du texte en temps réel | ✅ | — | ✅ | ✅ |
| Prise en charge de MCP | Client | Client et serveur | Client et serveur | Serveur |
| Autorisations des outils communes au chat et à MCP | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| Vérification de l’intention par un modèle avant les appels d’outils du chat | — | — | — | ✅ |
| Approbation intégrée des outils | [Chat](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | Chat | Formulaire, chat, MCP |
| Nouvelle approbation en cas de modification de l’aperçu | — | — | — | ✅ |
| Licence | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **Remarque** Certaines contributions au SDK MCP restent sous licence MIT. En production, les autorisations granulaires (FGA) de Mastra nécessitent une licence Enterprise Edition (EE).

## Déroulement d’un tour

Dans le chat, le modèle propose une étape à la fois. Le [moteur d’exécution Rust partagé](runtime/BOUNDARIES.md) décide quand effectuer une vérification, réessayer ou suspendre le tour en attendant une approbation. Votre SDK vérifie les autorisations et exécute vos outils. Les clients MCP gèrent leur propre boucle.

```mermaid
flowchart TD
    Start[User request and authorized tools] --> Model[Generate next step]
    Model -->|Reply| Reply[Validate and reply]
    Model -->|Tool call| Review[Validate arguments and review]
    Review -->|Rejected| Model
    Review -->|Read| Read[Run tool and add evidence] --> Model
    Review -->|Change| Offer[Show a new preview for approval]
    Offer -->|Approved| Check{Terms unchanged?}
    Check -->|No| Offer
    Check -->|Yes| Commit[Commit and save receipt]
```

Découvrez comment [Agent Harness vérifie un tour](docs/concepts/agent-loop.md), comment [obtenir une approbation](docs/typescript/approval.md) et comment [récupérer une réponse perdue](docs/reference/errors.md#when-the-outcome-is-unknown).
