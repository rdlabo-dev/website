---
title: "Outil · TypeScript"
sourceRevision: 9c92c77219aa432c7bf81ff86ca1431ae59be9f84f57f6782b4afd8222b5b226
---

Un outil de lecture est une fonction que vous pouvez appeler directement. Pour permettre à un autre appelant de l’utiliser, passez cette même fonction à un [agent](agent.md) ou à un [serveur MCP](mcp.md).

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

Cet exemple s’exécute sous Node.js 24. Il utilise Zod, mais vous pouvez [réutiliser un autre validateur](#schemas).

## Lecture

Enregistrez ce code dans `lookup.mjs` et exécutez `node lookup.mjs`. Aucun modèle ni clé API n’est nécessaire.

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

Pour quatre personnes, la recherche renvoie deux créneaux. Pour six, `await tables({ guests: 6 })` renvoie uniquement `["20:00"]`.

## tool()

La clé dans `tools: { tables }` donne son nom à l’outil pour le chat et MCP.

| Option | Rôle |
| --- | --- |
| `description` | Indiquer au modèle quand utiliser l’outil. |
| `inputSchema` | Valider les arguments fournis par l’appelant. |
| `outputSchema` | Valider le résultat public. |
| `execute` | Appeler le service avec les arguments validés. |
| `enabled` | [Contrôler l’accès](#context-and-permissions) pour chaque appelant. |

## Schémas

Les lectures directes acceptent [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), y compris les validateurs asynchrones. Pour le chat, les sorties structurées et MCP, choisissez un schéma qui implémente aussi Standard JSON Schema V1. `agent.handle` utilise les mêmes schémas d’outils que `agent.run`.

- Les entrées du modèle utilisent draft-07. Les résultats des outils et MCP utilisent draft-2020-12.
- Les objets Zod conservent le contrôle strict des clés. Configurez les autres validateurs pour refuser les champs supplémentaires si nécessaire.
- Utilisez des transformations déterministes dont la sortie peut être représentée par un schéma. L’approbation valide de nouveau l’entrée initiale.

## Contexte et droits d’accès

| `enabled` | Lecture directe | Chat | MCP |
| --- | --- | --- | --- |
| Omis | Autorisée | Disponible | Échec de l’enregistrement |
| `true` | Autorisée | Disponible | Disponible |
| `false` | Refusée | Masqué | Masqué |
| Prédicat | Autorisée si vrai | Visible si vrai | Visible si vrai |

Utilisez `true` pour les données publiques. Pour les réservations privées, déduisez [`context`](../guides/context.md) de l’identité du client connecté et revérifiez ses droits dans le service.

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

## Actions

Une lecture renvoie des données. Une action propose une modification et attend l’approbation.

| Option | Rôle |
| --- | --- |
| `preview` | Montrer la modification à la personne qui décide. |
| `previewInChat` | Permettre aussi au modèle de demander une estimation en lecture seule. |
| `reconcile` | Retrouver le reçu par identifiant d’action si la réponse se perd. |

Choisissez une option d’aperçu et fournissez `reconcile`. Voir la [définition de l’action](approval.md#define-an-action) et la [référence TypeScript](../reference/@agent-inside.core.md#tool).
