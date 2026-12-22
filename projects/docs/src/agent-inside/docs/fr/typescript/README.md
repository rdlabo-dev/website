---
title: "Outil · TypeScript"
sourceRevision: 20c171f7e07336b5ad4a7c722a0c0b602db8c2e9158487223a8005044db430b1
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

Les agents et MCP exigent une approbation pour les modifications. Par défaut, appeler une action comme une fonction l’exécute immédiatement.

| Option | Rôle |
| --- | --- |
| `id` | Attribuer à chaque action un identifiant stable comme `booking.update`. Il est facultatif pour les lectures. |
| `preview` | Montrer la modification à la personne qui décide. |
| `previewInChat` | Permettre aussi au modèle de demander une estimation en lecture seule. |
| `reconcile` | Retrouver le reçu par identifiant d’action si la réponse se perd. |

Choisissez une option d’aperçu. Fournissez `reconcile` pour les agents et MCP. Chaque agent ou serveur MCP refuse les identifiants en double, y compris ceux des lectures. Voir la [définition de l’action](approval.md#define-an-action) et la [référence TypeScript](../reference/@agent-inside.core.md#tool).

## Afficher un aperçu et enregistrer via le même point de terminaison

Pour un formulaire doté de son propre processus d’approbation, activez le mode aperçu dans le code du serveur. Passez la réservation authentifiée en contexte. N’acceptez du client que les données d’entrée et, éventuellement, l’empreinte.

```ts
const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

1. Omettez l’empreinte pour obtenir `{preview, hash}`. Affichez le résumé, les changements et les éventuels avertissements. La révision reste privée.
2. Après confirmation, envoyez les mêmes données et la même empreinte. Si l’empreinte correspond, l’action s’exécute une fois par appel sans régénérer l’aperçu et renvoie la sortie validée. Sinon, vous recevez un nouvel aperçu. Donnez à la réponse de prévisualisation une structure distincte de celle de votre sortie.
3. Avant d’écrire, revérifiez les droits, la cible et les conditions actuelles dans votre service. L’empreinte couvre l’identifiant de l’outil et l’entrée JSON validée. Tout le monde peut la calculer. Elle ne prouve ni le consentement ni l’actualité des données et ne peut empêcher la réexécution d’une requête déjà envoyée.

Si le gestionnaire de modification renvoie `{"status":"version_conflict"}`, l’appel direct renvoie uniquement `{"status":"not_executed"}`. Rechargez l’enregistrement et demandez une nouvelle décision. Le schéma de réussite ne s’applique qu’aux écritures terminées.

Le mode aperçu utilise la même entrée JSON normalisée pour le calcul de l’empreinte, l’aperçu et l’exécution. Utilisez des clés de type chaîne et des tableaux explicites lorsque l’ordre importe. Conservez le même SDK pour les deux requêtes.

Les appels directs vérifient `enabled` et valident l’entrée et la sortie d’exécution. Ils ne fournissent ni révision ni identifiant d’action gérés par le SDK. Votre application gère l’approbation et les envois en double. Pour permettre la récupération à partir d’un stockage persistant, utilisez [l’approbation dans un fil](approval.md).
