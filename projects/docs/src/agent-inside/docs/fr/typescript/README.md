---
title: "Outil · TypeScript"
sourceRevision: 4db8e282918199c2c4a378eec2d61e690b34b36d3256ada46b07eb5ba02a0738
---

Un outil de lecture est une fonction que vous pouvez appeler directement. Pour permettre à un autre appelant de l’utiliser, passez cette même fonction à un [agent](agent.md) ou à un [serveur MCP](mcp.md).

```sh
npm install @agent-inside/core zod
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

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview: false` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

| Option | Rôle |
| --- | --- |
| `id` | Attribuer à chaque action un identifiant stable comme `booking.update`. Il est facultatif pour les lectures. |
| `preview` | Montrer la modification à la personne qui décide. |

Pour les estimations, enregistrez une lecture qui renvoie le prix. Chaque agent ou serveur MCP refuse les identifiants en double, même pour les lectures. Consultez la [définition de l’action](approval.md#define-an-action) et la [référence TypeScript](../reference/@agent-inside.core.md#tool).

## Demander une approbation

[Soumettez un formulaire sans modèle](approval.md#request-approval-from-a-form) ou [utilisez le chat](approval.md#request-approval-from-chat). Les deux suivent le même [processus de confirmation et de récupération](approval.md#confirm-or-decline).

L’aperçu doit renvoyer un `summary` et une `revision` privée contenant chacun du texte non blanc, et un objet `changes` non vide. Les `warnings` facultatifs forment un tableau de chaînes. L’aperçu sérialisé ne doit pas dépasser 16 Kio.

Envoyez des arguments JSON. Une transformation du schéma peut renvoyer une `Date` valide ou des valeurs JSON simples. Le SDK conserve l’entrée initiale et la revalide à l’approbation. Gardez les transformations déterministes et liez toutes les conditions essentielles à la révision.

Les lectures et actions directes acceptent `{ context, logger, signal }`. Les lectures et aperçus reçoivent le signal de l’appelant si disponible. Une fois l’écriture approuvée lancée, le SDK finit d’enregistrer son résultat même si l’appelant se déconnecte.

### Conflits de version

Si la révision a changé sans écriture, renvoyez `{"status":"version_conflict"}`. L’appelant reçoit `{"status":"not_executed"}`. Produisez un nouvel aperçu et redemandez l’approbation.

Les appels immédiats ne fournissent ni révision approuvée ni identifiant d’action. Utilisez l’[approbation dans un fil](approval.md) pour pouvoir récupérer l’état durablement.
