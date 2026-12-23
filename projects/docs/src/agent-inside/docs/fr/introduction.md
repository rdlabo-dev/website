---
title: "Introduction"
sourceRevision: b3f2d2ec75dc091371f0c62a5af2099e8552a832e6bf39102e58852682afbe29
---

**Un agent IA intégré à votre application.**

Les utilisateurs peuvent piloter l’application qu’ils connaissent déjà avec leurs propres mots. Ils voient ce qui va changer et décident s’ils souhaitent poursuivre.

Agent Inside est une bibliothèque d’agents IA pour TypeScript et Python. Définissez une seule fois vos fonctions existantes comme outils pour partager leur logique métier et leurs droits d’accès entre le chat intégré et les serveurs MCP.

[Essayer le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Créé en 2018 pour [Serverless NestJS](examples/typescript/serverless-nestjs/), ce dépôt accueille Agent Inside depuis 2026.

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

Votre application définit la logique métier. Agent Inside gère l’agent.

Prenons une application de réservation de restaurant.

« Combien coûterait une réservation pour quatre ? »\
« Modifiez ma réservation pour quatre personnes. »

Les deux demandes peuvent produire `{ guests: 4 }`. Enregistrez une lecture pour les devis et une action pour les modifications. Les deux utilisent la même fonction tarifaire. Dans le chat, Agent Inside vérifie que l’appel d’outil proposé correspond à la conversation. Par défaut, l’action attend l’approbation avant de modifier la réservation.

Lorsque le client approuve le prix de 200 $, Agent Inside demande à l’application un nouvel aperçu de la modification. Si le prix est passé à 220 $, Agent Inside laisse la réservation intacte et exige une [nouvelle approbation](docs/guides/approval.md).
[Essayez de modifier la réservation](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) sans clé d’API. Sélectionnez **Approuver** pour simuler la hausse du prix. Seul **Approuver $220** modifie la réservation de démonstration.

## Une seule définition, trois usages

[Essayez le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) sans clé d’API. Dans **Restaurant**, choisissez **5 personnes** pour observer l’évolution des disponibilités. Passez à **MCP** pour examiner les entrées et les sorties du même outil.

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

**Appeler l’outil directement**

```js
await tools.tables({ guests: 4 });
```

**Laisser l’agent appeler l’outil**

```js
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools });
await agent.run('A table for four tonight?');
```

**Exposer l’outil via MCP**

```js
import { createMcpServer } from '@agent-inside/mcp';

export const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
```

[Démarrage rapide avec TypeScript](docs/typescript/README.md)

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

**Appeler l’outil directement**

```python
tables(4)
```

**Laisser l’agent appeler l’outil**

```python
from agent_inside import Agent

agent = Agent(model, tools=tools)
await agent.run("A table for four tonight?")
```

**Exposer l’outil via MCP**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1.0.0", tools=tools, allowed_hosts=["booking.example.com"],
)
```

[Démarrage rapide avec Python](docs/python/README.md)
