---
title: "Démarrage rapide (Python)"
sourceRevision: d597c1013a908119ada6bbb2f8af78af5f259febd5a04d1fc330a47f6e322b03
---

Définissez `tables` une fois pour répondre à « Avez-vous une table pour quatre ce soir ? » puis utilisez cet outil dans votre application, le chat et MCP.

## Installation

Installez Agent Inside.

```sh id=quickstart-install-core
python -m pip install agent-inside
```

## Définir un outil

Utilisez `@tool` pour définir `tables`, une fonction qui renvoie les horaires disponibles ce soir pour un nombre de convives donné.

```python id=quickstart-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

## Utiliser l’outil
### 1. Appeler directement l’outil

Appelez `tables` pour connaître les horaires disponibles pour quatre personnes.

```python id=quickstart-call-tables
times = tables(4, storage=storage)
print(", ".join(times))  # 19:00, 20:00
```

### 2. Utiliser l’outil dans le chat

Passez un modèle OpenAI et `tables` à `Agent` pour poser la même question dans le chat. Votre fournisseur peut facturer les appels au modèle.

```sh id=quickstart-install-openai
python -m pip install openai
```

[Créez une clé d’API OpenAI](https://platform.openai.com/api-keys) et définissez la variable d’environnement `OPENAI_API_KEY`.

```sh
export OPENAI_API_KEY='your-api-key'
```

Le client `AsyncOpenAI` lit automatiquement la clé dans cette variable.

```python id=quickstart-chat
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)

if __name__ == "__main__":
    asyncio.run(main())
```

Exemple de réponse

> Nous avons des tables à 19 h et à 20 h.

### 3. Exposer l’outil via MCP

Passez `tables` à `create_mcp_server()` pour permettre aux applications d’IA externes compatibles MCP de consulter les disponibilités. Le serveur n’a besoin ni de modèle ni de clé d’API.

```sh id=quickstart-install-mcp
python -m pip install "agent-inside[mcp]" uvicorn
```

```python id=quickstart-mcp-server
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

Enregistrez `tables` et `app` dans `restaurant.py` puis exécutez `python -m uvicorn restaurant:app`. [Appelez l’outil depuis un client MCP](../examples/python-mcp.md#call-the-tool) à l’adresse `http://127.0.0.1:8000/mcp` et vérifiez que pour quatre personnes, vous obtenez `19:00` et `20:00`.

## Résumé

Votre application, l’agent de chat et le serveur MCP appellent la même fonction `tables`. Si les règles de disponibilité changent, il suffit de les modifier à un seul endroit.

### Pour en savoir plus

| Objectif | Guide |
| --- | --- |
| Réutiliser les fonctions existantes et gérer l’accès par utilisateur | [Outils](tools.md) |
| Ajouter un chat IA à votre application | [Agents](agent.md) |
| Conserver l’historique et l’état d’exécution dans une base de données | [Stockage](storage.md) |
| Demander une approbation avant d’exécuter un outil | [Approbation](approval.md) |
| Contrôler l’accès à votre serveur MCP | [Authentification et autorisation MCP](authorization.md) |
