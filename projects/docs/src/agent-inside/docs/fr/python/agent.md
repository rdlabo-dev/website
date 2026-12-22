---
title: "Agent · Python"
sourceRevision: 9af3eee2abfb423cb61120a8ebd9b3f35ed5aadae1b85e2a3f7367e932eb2379
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## Agent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
python -m pip install agent-inside==0.3.0 openai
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
        if result.finish_reason == "completed":
            print(result.text)

asyncio.run(main())
```

Enregistrez le code dans `chat.py` et exécutez `python chat.py` avec Python 3.12 ou une version ultérieure. La réponse devrait inclure 19:00 et 20:00.

| Option | Quand l’utiliser |
| --- | --- |
| `model` | Utilisez un modèle prenant en charge les appels d’outils. Omettez-le pour les propositions issues d’un formulaire et la reprise. |
| `tools` | Liste des fonctions décorées. Fournissez uniquement les opérations nécessaires à cet agent. |
| `reviewer` | Par défaut, le modèle du chat évalue les appels. [Choisir un autre modèle](models.md#choose-a-separate-reviewer). |
| `storage` | Rouvrir les conversations entre deux requêtes. Les actions exigent un stockage persistant. |
| `version` | Identifier le contrat enregistré. Obligatoire pour les actions. |

<a id="async-run"></a>

## async agent.run()

Exécutez un tour. Vérifiez `result.finish_reason` avant d’utiliser la réponse.

| Valeur | Marche à suivre |
| --- | --- |
| `completed` | Lire `text` ou la valeur typée `output`. Pour une écriture, vérifier `result.action_status`. |
| `interrupted` | Afficher l’aperçu et attendre une décision. |
| `outcome_unknown` ou `thread_conflict` | Vérifier l’état enregistré avant de réessayer. |
| `limit`, `max_steps` ou `error` | Traiter l’arrêt sans supposer que la tâche a réussi. |

Le tour peut se terminer normalement même si l’action est refusée. Seule une valeur de `action_status` égale à `completed` confirme que l’écriture est terminée.

<a id="thread"></a>

## agent.thread()

`agent.thread()` démarre une conversation. Un agent sans modèle peut uniquement rouvrir une conversation enregistrée.

### async thread.run()

Réutilisez le même fil pour les questions suivantes. Exécutez ce code dans le bloc `async with` tant que le client est ouvert.

```python
thread = agent.thread()
await thread.run("Which times are available for four tonight?")
follow_up = await thread.run("What about six?")
```

La première réponse devrait inclure 19:00 et 20:00. Seul le créneau de 20:00 convient pour six personnes.

### Quand le fil est-il enregistré ?

| Appel | Durée de vie |
| --- | --- |
| `agent.run` en lecture seule | Aucun fil, même avec un stockage. Pour l’historique géré par l’application, passez les paires de questions et réponses dans `prior`. Si vous passez `prior` à `thread.run`, vous obtenez `thread_conflict`. |
| `thread.run` | En mémoire par défaut. Configurez un stockage pour rouvrir la conversation plus tard. |
| `agent.run` avec des actions disponibles | Un nouveau fil à chaque appel, même pour une question. |

Rouvrez le fil avec `agent.thread(id=id)`. Limitez le stockage au propriétaire authentifié et à la ressource. Recréez les outils autorisés et le contexte à chaque requête. Un appel au modèle interrompu ne peut pas reprendre à mi-parcours.

## Approbation et reprise

Seuls les fils dotés d’[actions](approval.md#define-an-action) prennent en charge ces méthodes. Ici, `context` identifie la réservation autorisée.

### async thread.resume()

Envoyez la décision de l’utilisateur avec l’identifiant d’action de l’offre qui lui a été présentée.

```python
result = await thread.resume(action_id=action_id, approved=approved, context=context)
```

### async thread.restore()

Si la réponse se perd, examinez le dernier état enregistré avant de réessayer une modification.

```python
result = await thread.restore(context=context)
```

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context)` traite une requête ASGI. Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Sans modèle, il peut reprendre ou restaurer les actions enregistrées. Les questions renvoient `thread_conflict` (HTTP 409 pour JSON).

[Référence Python](../reference/python.md#agent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
