---
title: "Démarrage rapide (TypeScript)"
sourceRevision: 7e177a658db71d3dcfed5bdb81b735f3a045506b67c3805275d2f2a247858c27
---

Définissez `tables` une fois pour répondre à « Avez-vous une table pour quatre ce soir ? » puis utilisez cet outil dans votre application, le chat et MCP.

## Installation

<!-- text=readme-dependencies -->
Installez Agent Inside et Zod.

```sh id=quickstart-install-core
npm install @agent-inside/core zod
```

## Définir un outil

Utilisez `tool()` pour définir `tables`, une fonction qui renvoie les horaires disponibles ce soir pour un nombre de convives donné.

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

## Utiliser l’outil
### 1. Appeler directement l’outil

Appelez `tables` pour connaître les horaires disponibles pour quatre personnes.

```ts id=quickstart-call-tables
const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

### 2. Utiliser l’outil dans le chat

Passez un modèle OpenAI et `tables` à `createAgent()` pour poser la même question dans le chat. Votre fournisseur peut facturer les appels au modèle.

```sh id=quickstart-install-openai
npm install @ai-sdk/openai
```

[Créez une clé d’API OpenAI](https://platform.openai.com/api-keys) et définissez la variable d’environnement `OPENAI_API_KEY`.

```sh
export OPENAI_API_KEY='your-api-key'
```

<!-- text=readme-api-key -->
La fonction `openai()` lit automatiquement la clé dans cette variable.

```ts id=quickstart-chat
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { tables } })
const reply = await agent.run('Can you seat four tonight?', { storage })
if (reply.status === 'completed') {
  console.log(reply.output)
}
```

Exemple de réponse

> Nous avons des tables à 19 h et à 20 h.

### 3. Exposer l’outil via MCP

Passez `tables` à `createMcpServer()` pour permettre aux applications d’IA externes compatibles MCP de consulter les disponibilités. Le serveur n’a besoin ni de modèle ni de clé d’API.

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
Montez le gestionnaire `request => server.handle(request)` sur `/mcp`. [Appelez l’outil depuis un client MCP](../examples/typescript-mcp.md#call-the-tool) et vérifiez que pour quatre personnes, vous obtenez `19:00` et `20:00`.

## Résumé

Votre application, l’agent de chat et le serveur MCP appellent la même fonction `tables`. Si les règles de disponibilité changent, il suffit de les modifier à un seul endroit.

### Pour en savoir plus

| Objectif | Guide |
| --- | --- |
| Réutiliser les fonctions existantes et gérer l’accès par utilisateur | [Outils](tools.md) |
| Ajouter un chat IA à votre application | [Agents](agent.md) |
| Conserver l’historique et l’état d’exécution dans une base de données | [Stockage](storage.md) |
| Demander une approbation avant d’exécuter un outil | [Approbation](approval.md) |
| Contrôler l’accès à votre serveur MCP | [Authentification et autorisation MCP](authorization.md) |
