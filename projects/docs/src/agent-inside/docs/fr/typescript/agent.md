---
title: "Agent · TypeScript"
sourceRevision: a038f392327cee1c906ab9d78a65e2ce5d35f3a4a686b0c8873745621d9d7401
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## createAgent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4 zod@^4.5.4
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.finishReason === 'completed') console.log(result.text)
```

Enregistrez le code dans `chat.mjs` et exécutez `node chat.mjs` sous Node.js 24. La réponse devrait inclure 19:00 et 20:00.

| Option | Quand l’utiliser |
| --- | --- |
| `model` | Utilisez un modèle prenant en charge les appels d’outils. Omettez-le pour les propositions issues d’un formulaire et la reprise. |
| `tools` | Objet regroupant les outils par nom. Fournissez uniquement les opérations nécessaires à cet agent. |
| `reviewer` | Par défaut, le modèle du chat évalue les appels. [Choisir un autre modèle](models.md#choose-a-separate-reviewer). |
| `storage` | Rouvrir les conversations entre deux requêtes. Les actions exigent un stockage persistant. |
| `version` | Identifier le contrat enregistré. Obligatoire pour les actions. |

<a id="async-run"></a>

## async agent.run()

Exécutez un tour. Vérifiez `result.finishReason` avant d’utiliser la réponse.

| Valeur | Marche à suivre |
| --- | --- |
| `completed` | Lire `text` ou la valeur typée `output`. Pour une écriture, vérifier `result.actionStatus`. |
| `interrupted` | Afficher l’aperçu et attendre une décision. |
| `outcome_unknown` ou `thread_conflict` | Vérifier l’état enregistré avant de réessayer. |
| `limit`, `max_steps` ou `error` | Traiter l’arrêt sans supposer que la tâche a réussi. |

Le tour peut se terminer normalement même si l’action est refusée. Seule une valeur de `actionStatus` égale à `completed` confirme que l’écriture est terminée.

<a id="thread"></a>

## agent.thread()

`agent.thread()` démarre une conversation. Un agent sans modèle peut uniquement rouvrir une conversation enregistrée.

### async thread.run()

Réutilisez le même fil pour les questions suivantes.

```ts
const thread = agent.thread()
await thread.run('Which times are available for four tonight?')
const followUp = await thread.run('What about six?')
```

La première réponse devrait inclure 19:00 et 20:00. Seul le créneau de 20:00 convient pour six personnes.

### Quand le fil est-il enregistré ?

| Appel | Durée de vie |
| --- | --- |
| `agent.run` en lecture seule | Aucun fil, même avec un stockage. Pour l’historique géré par l’application, passez les paires de questions et réponses dans `prior`. Si vous passez `prior` à `thread.run`, vous obtenez `thread_conflict`. |
| `thread.run` | En mémoire par défaut. Configurez un stockage pour rouvrir la conversation plus tard. |
| `agent.run` avec des actions disponibles | Un nouveau fil à chaque appel, même pour une question. |

Rouvrez le fil avec `agent.thread({ id })`. Limitez le stockage au propriétaire authentifié et à la ressource. Recréez les outils autorisés et le contexte à chaque requête. Un appel au modèle interrompu ne peut pas reprendre à mi-parcours.

## Approbation et reprise

Seuls les fils dotés d’[actions](approval.md#define-an-action) prennent en charge ces méthodes. Ici, `context` identifie la réservation autorisée.

### async thread.resume()

Envoyez la décision de l’utilisateur avec l’identifiant d’action de l’offre qui lui a été présentée.

```ts
const result = await thread.resume({ actionId, approved }, { context })
```

### async thread.restore()

Si la réponse se perd, examinez le dernier état enregistré avant de réessayer une modification.

```ts
const result = await thread.restore({ context })
```

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context })` traite une requête Fetch. Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Sans modèle, il peut reprendre ou restaurer les actions enregistrées. Les questions renvoient `thread_conflict` (HTTP 409 pour JSON).

[Référence TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
