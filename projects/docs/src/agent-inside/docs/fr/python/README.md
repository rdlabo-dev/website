---
title: Python
sourceRevision: b5741c6bf44e1b8aa8365f7e140738169c326873f4f02be7e87d86297ceab98e
---

Demandez une table pour quatre ce soir. Le modèle appelle une fonction Python. Les annotations de type décrivent les entrées et la docstring indique quand l’appeler.

[Essayez le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) en choisissant **Python** et **Modèle simulé**. Sélectionnez **5 personnes** pour voir qu’il ne reste que le créneau de 20 h. Aucune installation ni clé API n’est nécessaire.

## Rechercher une table

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# À la racine du dépôt avec Rust installé
python -m pip install './sdk/python[chat]'
```

Définissez `OPENROUTER_API_KEY` et `OPENROUTER_MODEL` sur le serveur. Choisissez un modèle permettant d’imposer une fonction et prenant en charge `parallel_tool_calls`. **La génération et la vérification sont payantes.**

Fichier: `first.py` → `python first.py`

```python
import asyncio
import os
from agent_inside import Agent
from agent_inside.providers import openai_compatible

def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    if guests > 6:
        return []
    return ["7 pm", "8 pm"] if guests <= 4 else ["8 pm"]

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
agent = Agent(model=model, tools=[tables])

async def main():
    thread = agent.start_thread()
    for question in ("A table for four tonight?", "For six?"):
        result = await thread.run(question)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)

asyncio.run(main())
```

Comptez 19 h ou 20 h pour quatre, puis seulement 20 h pour six. La formulation peut varier. Remplacez `guests <= 4` par `guests <= 6` pour obtenir les mêmes choix.

La deuxième question reprend le premier échange du [fil](conversations.md).

Demandez ensuite « Pour six demain ? ». Vérifiez que la réponse précise que seules les disponibilités de ce soir sont connues, sans rien affirmer pour demain. [Vérification](../architecture.md#the-turn-loop)

## Intégration dans votre application

Remplacez l’exemple par [une recherche limitée aux droits de l’appelant](tools.md). Isolez les [conversations](conversations.md) et partagez la recherche via [MCP](mcp.md). Une recherche ne réserve aucune table. Demandez une [approbation](confirmation.md) pour toute modification.

Pour une interface, [renvoyez un résultat typé](api.md#agenthandle) au format JSON ou SSE.
