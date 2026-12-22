---
title: "Agent · TypeScript"
sourceRevision: 1f3b7c528042069d7a0abe9ccad2c741f157e1506cdb8204f205faa31d1a7946
---

Un agent utilise un modèle pour répondre aux questions et appeler des outils. Cet exemple utilise un [modèle configuré](models.md) et la [fonction tables](README.md#read) de votre application.

## run

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four?')
if (result.finishReason === 'completed') console.log(result.text)
```

Avec des outils de lecture seule, `run` ne crée aucun fil, même avec un stockage configuré. Pour réutiliser l’historique de l’application, passez les paires question-réponse autorisées dans `prior`.

Pour un agent doté d’actions, fournissez un stockage et une version de contrat. Chaque appel à `agent.run` démarre un fil, même pour une simple question. La fin d’un tour ne suffit pas à confirmer une écriture. Vérifiez `result.actionStatus`.

## thread

```ts
const thread = agent.thread()
await thread.run('A table for four?')
await thread.run('How about six?')
```

Par défaut, un fil garde l’historique en mémoire. Avec un stockage, rouvrez-le avec `agent.thread({ id })`. Limitez le stockage au propriétaire authentifié et à la ressource, puis reconstruisez le contexte à chaque requête. Un [stockage partagé](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) permet à une autre instance de reprendre au dernier point enregistré. Un appel au modèle en cours ne peut pas reprendre à mi-parcours.

## Approbation et reprise

Pour une action, transmettez à `await thread.resume({ actionId, approved })` la décision relative à l’offre affichée. Si la réponse se perd, utilisez `await thread.restore()` avant de réessayer. Un [agent sans modèle](drafts.md#draft-a-change-in-an-existing-form) peut proposer une action par son nom et rouvrir le fil correspondant par identifiant.

## handle

`return agent.handle(request, { context })` traite une requête Fetch. En [HTTP](../guides/http.md), une seule route POST authentifiée gère le chat, l’approbation et la reprise.

[Référence TypeScript](../api/@agent-inside.core.md#createagent) · [Limites de conversation](../../BUILD.md#paging-and-conversation-limits)
