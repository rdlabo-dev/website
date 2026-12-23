---
title: "Agent · TypeScript"
sourceRevision: ce339656d442783dde84ace43efa13cc62dac92999500fae147570ae92fd47bc
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## createAgent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
npm install @agent-inside/core @ai-sdk/openai zod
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
if (result.status === 'completed') console.log(result.output)
```

Enregistrez le code dans `chat.mjs` et exécutez `node chat.mjs` sous Node.js 24. La réponse devrait inclure 19:00 et 20:00.

| Option | Quand l’utiliser |
| --- | --- |
| `model` | Obligatoire pour le chat. Les formulaires appellent l’action directement. |
| `tools` | Objet regroupant les outils par nom. Fournissez uniquement les opérations nécessaires à cet agent. |
| `reviewer` | Par défaut, le modèle du chat évalue les appels. [Choisir un autre modèle](models.md#choose-a-separate-reviewer). |
| `version` | Identifier le contrat enregistré. Obligatoire pour les actions. |

<a id="async-run"></a>

## async agent.run()

Consultez `result.status` pour déterminer la suite dans l’application.

| État | Marche à suivre |
| --- | --- |
| `completed` | Lisez la réponse textuelle ou typée dans `result.output`. |
| `pending` | Affichez l’offre et demandez une décision, y compris si les conditions changent. |
| `executed` | Affichez la confirmation publique de `output` et rechargez l’enregistrement. |
| `rejected` | La personne a refusé. Laissez l’enregistrement intact. |
| `not_executed` | Le service confirme l’absence d’écriture. Actualisez les données avant de proposer une modification. |
| `outcome_unknown` | [Vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de réessayer. |

Encadrez les appels susceptibles d’échouer avec `try/catch`. Un conflit de fil, un budget épuisé, la limite d’étapes atteinte ou une réponse finale invalide lève une exception standard `Error`. Consultez le [journal des tours](../guides/context.md#observing-calls) pour les détails. Les exceptions applicatives se propagent. Après la perte d’une réponse, restaurez le fil avant toute nouvelle écriture.

<a id="thread"></a>

## Questions de suivi

Passez `storage` pour enregistrer la conversation, lectures comprises. Omettez `threadId` au début. Pour les questions suivantes, passez l’UUID renvoyé dans `threadId`. À chaque appel, limitez le stockage à l’utilisateur authentifié et à la ressource. Ne partagez un agent que si ses outils et son contexte respectent ce périmètre.

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

Pour une seule lecture, omettez `storage`. Si l’application gère déjà l’historique, passez des paires question-réponse dans `prior`. Elles ne servent qu’au premier tour. Avec stockage, le SDK enregistre la nouvelle question et sa réponse sans copier les paires fournies dans le fil. Une question de suivi avec `threadId` lit son propre historique et n’accepte pas `prior`.

## Approbation et reprise

Si vous assemblez les outils à l’exécution et que le registre peut contenir des actions, définissez `version` et fournissez un stockage délimité. Le même agent peut accepter les décisions et restaurer les offres. Un worker sans action refuse les deux opérations avant d’ouvrir le stockage.

Pour les [actions](approval.md#define-an-action), passez le contexte autorisé et le stockage à chaque requête. Affichez l’aperçu complet, puis envoyez la décision explicite avec l’identifiant affiché. Si la réponse se perd, lisez le dernier état enregistré avec `agent.restore`.

```ts
const result = await agent.run(message, { context, storage })
if (result.status === 'pending') {
  const approved = await confirmInApp(result)
  const decision = approved ? { approve: result.actionId } : { reject: result.actionId }
  return agent.run({ ...decision, context, storage })
}
```

Utilisez `agent.run(question, { threadId, context, storage })` pour une question de suivi et `agent.restore(threadId, { context, storage })` pour la récupération.

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context, storage })` traite une requête Fetch. Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Les décisions et la récupération n’appellent pas le modèle.

[Référence TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
