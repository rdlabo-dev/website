---
title: "Agent · Python"
sourceRevision: 93bdf91b27ccb26de1c9a982ee2ce567be98533655d0ed3e4e749a208cd89459
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## Agent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

Enregistrez le code dans `chat.py` et exécutez `python chat.py` avec Python 3.12 ou une version ultérieure. La réponse devrait inclure 19:00 et 20:00.

| Option | Quand l’utiliser |
| --- | --- |
| `model` | Obligatoire pour le chat. Les formulaires appellent l’action directement. |
| `tools` | Liste des fonctions décorées. Fournissez uniquement les opérations nécessaires à cet agent. |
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

Encadrez les appels susceptibles d’échouer avec `try/except`. Un conflit de fil, un budget épuisé, la limite d’étapes atteinte ou une réponse finale invalide lève une exception standard `RuntimeError`. Consultez le [journal des tours](../guides/context.md#observing-calls) pour les détails. Les exceptions applicatives se propagent. Après la perte d’une réponse, restaurez le fil avant toute nouvelle écriture.

<a id="thread"></a>

## Questions de suivi

Passez `storage` pour enregistrer la conversation, lectures comprises. Omettez `thread_id` au début. Pour les questions suivantes, passez l’UUID renvoyé dans `thread_id`. À chaque appel, limitez le stockage à l’utilisateur authentifié et à la ressource. Ne partagez un agent que si ses outils et son contexte respectent ce périmètre.

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

Pour une seule lecture, omettez `storage`. Si l’application gère déjà l’historique, passez des paires question-réponse dans `prior`. Elles ne servent qu’au premier tour. Avec stockage, le SDK enregistre la nouvelle question et sa réponse sans copier les paires fournies dans le fil. Une question de suivi avec `thread_id` lit son propre historique et n’accepte pas `prior`.

## Approbation et reprise

Pour les [actions](approval.md#define-an-action), passez le contexte autorisé et le stockage à chaque requête. Affichez l’aperçu complet, puis envoyez la décision explicite avec l’identifiant affiché. Si la réponse se perd, lisez le dernier état enregistré avec `agent.restore`.

```python
result = await agent.run(message, context=context, storage=storage)
if result.status == "pending":
    approved = await confirm_in_app(result)
    return await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

Utilisez `agent.run(question, thread_id=thread_id, context=context, storage=storage)` pour une question de suivi et `await agent.restore(thread_id, context=context, storage=storage)` pour la récupération.

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context, storage=storage)` traite une requête ASGI. Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Les décisions et la récupération n’appellent pas le modèle.

[Référence Python](../reference/python.md#agent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
