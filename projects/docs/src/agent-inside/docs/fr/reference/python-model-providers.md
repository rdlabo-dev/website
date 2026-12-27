---
title: "Fournisseurs de modèles (Python)"
sourceRevision: c866c48428e067a8c7acc70739c7c1467422f4bdf8a4db932ae3e98c2177dbc4
---

Passez à `Agent` le modèle renvoyé par votre fournisseur. Vous pouvez utiliser les mêmes fonctions de création du fournisseur pour obtenir [un routeur et trois modèles](python-models.md#route-questions-by-difficulty).

## Créer un fournisseur

Les fonctions utilitaires des fournisseurs se trouvent dans `agent_inside.providers`.

| Appel | Entrée requise | Valeur de retour |
| --- | --- | --- |
| `create_openai(client)` | Client OpenAI asynchrone | Une fonction qui prend un identifiant de modèle et renvoie un adaptateur de chat. |
| `create_google(client)` | Client Google asynchrone | Une fonction qui prend un identifiant de modèle et renvoie un adaptateur de chat. |
| `chat(create, model=...)` | Fonction Chat Completions et identifiant de modèle | Adaptateur de chat. |

## Changer de fournisseur

Remplacez `id` par l’identifiant de modèle utilisé par votre fournisseur.

| Fournisseur | Connexion |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Point de terminaison compatible](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Un client Chat Completions configuré |
| Workers AI | [Point de terminaison Workers AI propre au compte](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

La fonction `create_openai(client)` utilise Chat Completions. Pour les points de terminaison compatibles, configurez d’abord l’URL de base et la clé API du client.

Pour connecter le même adaptateur à un autre service Chat Completions, passez l’URL racine de l’API à la création du client.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Fermez le client après utilisation.

### Vérifier les capacités du point de terminaison

Vérifiez les appels de fonctions, les formats de fichiers, les relevés de consommation et l’annulation pour chaque point de terminaison. Les réponses typées nécessitent aussi la prise en charge de JSON Schema. Un routeur dédié a seulement besoin de générer du texte pour renvoyer un niveau et un score de confiance au format JSON.

Les [tests de transport](../../test/providers.py) utilisent les SDK officiels avec des réponses locales.

## Fournisseurs personnalisés

### Essayer un fournisseur sans clé API

Cet exemple répond localement à une question prédéfinie.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### Implémenter `generate`

Avec un fournisseur personnalisé, `Agent.run()` et `Agent.stream()` appellent tous deux `generate`. Avec `stream()`, vous pouvez suivre la progression et attendre la réponse finale. L’agent ignore toute méthode `generate_stream` d’un fournisseur personnalisé. Pour diffuser le texte provisoire, utilisez l’un des adaptateurs intégrés avec un point de terminaison qui prend en charge la diffusion en continu.

| Argument | Signification |
| --- | --- |
| `question` | Message actuel de l’utilisateur ou texte à traiter pour une requête interne. |
| `system` | Instructions pour cet appel. |
| `history` | Conversation et résultats des outils dans l’ordre chronologique. |
| `files` | [Pièces jointes](../python/agent.md#attach-images-and-pdfs) facultatives. |
| `tools` | Chaque outil disponible possède une `description` et un `inputSchema`. Seules les lectures incluent `outputSchema`. |
| `output` | Schéma de réponse facultatif. |

Les entrées du dialogue peuvent inclure `previousReads`, une liste de paires `call` et `result` antérieures. Gardez-les avec la question d’origine, à part des données recueillies pour la question actuelle.

Transmettez les instructions, la question, l’historique et les fichiers fournis. N’annoncez que les outils fournis. Excluez les données privées de l’application des requêtes au modèle.

Renvoyez une paire contenant la réponse et le nombre total de jetons consommés pour l’appel. Utilisez `None` si la consommation est inconnue.

| Réponse | Exemple |
| --- | --- |
| Texte | `{"text": "We close at 8 PM."}` |
| Proposition d’appel d’outil | `{"calls": [{"name": "tables", "args": {"guests": 4}}]}` |
| Classification | `{"text": '{"tier":"routine","confidence":0.9}'}` |

Pour une réponse typée, placez dans `text` du JSON conforme au schéma `output`. Pour la classification, suivez les instructions de `system` et renvoyez le niveau et le score de confiance dans `text`.

Consultez `result.usage` pour obtenir le détail de la consommation de jetons déclarée. Si ces données manquent, un tour soumis à un budget ne peut plus appeler le modèle. Laissez l’annulation des tâches se propager dans le client asynchrone. Voir les [scénarios simulés de fournisseurs](../../test/model.py).
