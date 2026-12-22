---
title: "Outil · TypeScript"
sourceRevision: dfede8deb89e8df7b33c924b59ef408f2a2bdec688e10345620b8ad766a7f4a5
---

Appelez un outil de lecture directement, laissez un [agent](agent.md) l’appeler ou exposez-le via [MCP](mcp.md). Cet exemple utilise Node.js 24 et Zod.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

## Lecture

Enregistrez ce code dans `lookup.mjs` et exécutez `node lookup.mjs`. Aucun modèle ni identifiant n’est nécessaire.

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

## Contexte et droits d’accès

Définissez `enabled` explicitement pour MCP. Réservez `enabled: true` aux données publiques. Pour un outil privé `booking`, utilisez `enabled: (ctx: Context) => ctx.allowed` et transmettez séparément le contexte de l’appelant connecté.

```ts
await booking({}, { context })
```

Déduisez le contexte de la requête authentifiée. Limitez ses clients de services aux opérations autorisées et revérifiez les droits à l’exécution. Voir l’[exemple de réservation privée](../../test/tools.ts).

## Schémas

`inputSchema` valide l’objet des arguments. `outputSchema` définit le résultat public. Excluez les champs privés avant de renvoyer les données.

Les appels directs acceptent les validateurs [Standard Schema V1](https://standardschema.dev/) asynchrones. Les outils du modèle, les réponses structurées et MCP exigent aussi Standard JSON Schema V1. `agent.handle` et `agent.run` utilisent les mêmes schémas. Voir [HTTP avec ArkType](../../test/standard.mjs).

Les objets Zod conservent le contrôle strict des clés. Configurez les autres validateurs pour refuser au besoin les champs non déclarés. Les entrées du modèle utilisent draft-07. Les résultats et MCP utilisent draft-2020-12. Choisissez des transformations déterministes dont le schéma de sortie peut être représenté, afin de revalider l’entrée lors de l’approbation.

## Actions

Toute modification exige une approbation humaine. Utilisez `preview` pour la confirmation seule ou `previewInChat` pour partager une estimation en lecture seule dans le chat. Vérifiez la révision approuvée à la validation de la transaction et fournissez `reconcile` pour déterminer le résultat des écritures incertaines à partir de l’identifiant d’action.

[Approbation et reprise](drafts.md) · [Référence TypeScript](../api/@agent-inside.core.md#tool)
