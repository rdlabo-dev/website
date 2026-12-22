---
title: "Agent · Python"
sourceRevision: 684559322b49f93e3c027e3d58f2dcb04d7952176a24e920bf6f5743782fab6a
---

Un agent utilise un modèle pour répondre aux questions et appeler des outils. Cet exemple utilise un [modèle configuré](models.md) et la [fonction tables](README.md#read) de votre application dans un gestionnaire asynchrone.

## run

```python
from agent_inside import Agent

agent = Agent(model, tools=[tables])
result = await agent.run("Which times are available for four?")
if result.finish_reason == "completed":
    print(result.text)
```

Avec des outils de lecture seule, `run` ne crée aucun fil, même avec un stockage configuré. Pour réutiliser l’historique de l’application, passez les paires question-réponse autorisées dans `prior`.

Pour un agent doté d’actions, fournissez un stockage et une version de contrat. Chaque appel à `agent.run` démarre un fil, même pour une simple question. La fin d’un tour ne suffit pas à confirmer une écriture. Vérifiez `result.action_status`.

## thread

```python
thread = agent.thread()
await thread.run("A table for four?")
await thread.run("How about six?")
```

Par défaut, un fil garde l’historique en mémoire. Avec un stockage, rouvrez-le avec `agent.thread(id=id)`. Limitez le stockage au propriétaire authentifié et à la ressource, puis reconstruisez le contexte à chaque requête. Un [stockage partagé](../../test/worker.py) permet à une autre instance de reprendre au dernier point enregistré. Un appel au modèle en cours ne peut pas reprendre à mi-parcours.

## Approbation et reprise

Pour une action, transmettez à `await thread.resume(action_id=action_id, approved=approved)` la décision relative à l’offre affichée. Si la réponse se perd, utilisez `await thread.restore()` avant de réessayer. Un [agent sans modèle](drafts.md#draft-a-change-in-an-existing-form) peut proposer une action par son nom et rouvrir le fil correspondant par identifiant.

## handle

`await agent.handle(scope, receive, send, context=context)` traite une requête ASGI. En [HTTP](../guides/http.md), une seule route POST authentifiée gère le chat, l’approbation et la reprise.

[Référence Python](../api/python.md#agent) · [Limites de conversation](../../BUILD.md#paging-and-conversation-limits)
