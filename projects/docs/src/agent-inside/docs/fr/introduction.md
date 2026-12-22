---
title: "Introduction"
sourceRevision: 0161449c64e289e5d39fdd665e15407a673ddf6173f1661a1deaaa91ce222149
---

**Un agent IA intégré à votre application.**

Les utilisateurs peuvent piloter l’application qu’ils connaissent déjà avec leurs propres mots. Ils voient ce qui va changer et décident s’ils souhaitent poursuivre.

Agent Inside est une bibliothèque d’agents IA pour TypeScript et Python. Définissez une seule fois vos fonctions existantes comme outils pour partager leur logique métier et leurs droits d’accès entre le chat intégré et les serveurs MCP.

[Essayer le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Créé en 2018 pour [Serverless NestJS](examples/typescript/serverless-nestjs/), ce dépôt accueille Agent Inside depuis 2026.

## Pourquoi choisir Agent Inside ?

| Fonctionnalité TypeScript | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | **Agent Inside** |
| --- | :---: | :---: | :---: |
| Boucle de l’agent | ✅ | — | ✅ |
| Serveur MCP | — | ✅ | ✅ |
| Approbation humaine dans le chat | ✅ | — | ✅ |
| Évaluation par un modèle avant les appels d’outils locaux dans le chat | — | — | ✅ |
| Partage des droits entre le chat et MCP | — | — | ✅ |
| Outils en lecture seule issus des aperçus d’actions | — | — | ✅ |
| Nouvelle approbation en cas de modification de l’aperçu | — | — | ✅ |
| Client MCP | ✅ | ✅ | — |
| Diffusion du texte en temps réel | ✅ | — | — |

✅ SDK ou paquet officiel · — Application ou bibliothèque tierce

AI SDK et MCP SDK vous aident à créer des agents IA et des serveurs MCP. Agent Inside est conçu pour intégrer un agent IA à votre application existante.

**« Combien coûterait une réservation pour quatre ? »**\
**« Modifiez ma réservation pour quatre personnes. »**

Les deux demandes donnent `{ guests: 4 }`. Seule la seconde demande implique une modification de la réservation.

Dans le chat, Agent Inside vérifie les appels d’outils à la lumière de la conversation avant de les exécuter. Pour un devis, la réservation reste pour deux personnes. Pour une modification, il affiche le prix pour quatre et attend l’approbation. Si le prix change avant la confirmation, il redemande l’approbation.

Vous pouvez vous concentrer sur ce que font vos outils.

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
