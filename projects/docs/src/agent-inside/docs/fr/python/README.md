---
title: "Premiers pas avec Python"
sourceRevision: cfef100b9ba2f6a62659285da1efa0a668f967b68b19b8660581a4a90ba9cf37
---

Calculez le prix d’un dîner pour quatre, puis réutilisez `total` dans le chat ou via MCP.

## Encapsuler votre fonction

Les wheels prennent en charge CPython standard 3.12+ sous Linux avec glibc 2.17+ (x86-64 et arm64), macOS arm64 et Windows x86-64. Utilisez un environnement virtuel. Enregistrez le code dans `lookup.py` et exécutez `python lookup.py`.

```sh
python -m pip install agent-inside==0.3.0
```

```python
from agent_inside import tool

@tool()
def total(guests: int) -> int:
    """Dinner price in yen"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return guests * 5000

print(total(4))
```

Le programme affiche **20000**. L’application peut appeler cet [outil de lecture](../concepts/tools.md) sans modèle.

## Poser une question dans le chat

[Essayez le chat dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) avec le modèle simulé. Aucune clé API n’est requise.

Pour utiliser un modèle payant avec cette recherche, définissez `OPENAI_API_KEY` sur le serveur et ajoutez cet exemple à la fin du fichier de recherche.

`python -m pip install openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"), tools=[total])
        reply = await agent.run("What would dinner for four cost in yen?")
        if reply.finish_reason != "completed":
            raise RuntimeError(reply.finish_reason)
        print(reply.text)

asyncio.run(main())
```

Exécutez à nouveau le fichier. La réponse devrait indiquer 20 000 ¥. Le modèle choisit la formulation. Pour poursuivre la conversation, commencez par `thread = agent.thread()` et utilisez `await thread.run(question)` à chaque tour. Voir le [fonctionnement de la boucle de l’agent](../concepts/agent-loop.md). Gardez ces appels dans le bloc du client. [Utilisez un stockage partagé](../concepts/agent-loop.md#choose-a-conversation-lifetime) pour rouvrir un fil d’une requête à l’autre.

## Exposer la même recherche via MCP

Repartez de la [recherche initiale](#wrap-your-own-function) et omettez le bloc de chat pour que le chargement du serveur ne déclenche aucun appel payant. Pour ce tarif public, remplacez `@tool()` par `@tool(enabled=True)`. Pour les outils privés, vérifiez les droits de l’appelant authentifié. Ajoutez la configuration du serveur à la fin du fichier de recherche.

`python -m pip install "agent-inside[mcp]==0.3.0"`

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("dinner", version="1", tools=[total], allowed_hosts=["example.org"])
```

Remplacez `example.org` par votre hôte et montez `app` comme application ASGI. [Authentifiez les requêtes](mcp.md) avant de rendre le point de terminaison accessible. Un client MCP peut appeler `total` avec `{"guests": 4}` pour obtenir 20 000 ¥.

## Approuver une modification et la récupérer

Commencez par les [outils de réservation](../../test/booking.py). [Prévisualisez la modification, demandez l’approbation et récupérez une réponse perdue](drafts.md#from-a-question-to-a-confirmed-change). Vérifiez l’écriture avec le reçu du service.

## Utiliser votre serveur existant

Montez `agent.handle` comme gestionnaire ASGI pour les requêtes HTTP. Pour les outils privés, transmettez le contexte de l’utilisateur connecté à chaque requête. Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

Envoyez du JSON par POST. Demandez `text/event-stream` pour recevoir les événements de progression. Le gestionnaire tient compte des pondérations de `Accept`, choisit JSON par défaut et renvoie 406 avant d’exécuter l’agent si aucun format n’est accepté.

## Réutiliser les types Python

Déclarez le résultat public dans l’annotation de retour. L’[exemple de réservation](../../test/booking.py) utilise un `TypedDict` pour le reçu. Gardez le paramètre `context` de l’hôte accessible uniquement par mot-clé pour l’exclure des arguments du modèle.

## Pour aller plus loin

- [Préparer, modifier et approuver une modification dans un formulaire existant](drafts.md)
- [Connexions aux modèles, fichiers et réponses typées](models.md)
- [Protéger MCP et approuver des modifications](mcp.md)
- [Parcourir les résultats par page et comprendre les limites de conversation](../../BUILD.md#paging-and-conversation-limits)
- [Proposer un chat via HTTP](../../BUILD.md#app-http-endpoint)
- [Différences avec le SDK précédent](migration.md)
