---
title: "Fournisseurs de modèles (Python)"
sourceRevision: 805926f392a0ed1f80f44b50d0011b72cbaa880739c5bc32b5b7e4890a3ae4ba
---

Dans `Agent`, passez le modèle renvoyé par votre fournisseur comme `model`. Vous pouvez passer un objet de vérification distinct comme `reviewer`. Consultez la référence Core pour les [exigences des modèles et l’ordre de sélection du vérificateur](python-models.md).

## Créer un fournisseur

Les fonctions utilitaires des fournisseurs se trouvent dans `agent_inside.providers`.

| Appel | Entrée requise | Valeur de retour |
| --- | --- | --- |
| `create_openai(client)` | Client OpenAI asynchrone | Fournisseur avec chat et `decision_model(model)`. |
| `create_google(client)` | Client Google asynchrone | Fournisseur avec chat et `decision_model(model)`. |
| `chat(create, model=...)` | Fonction Chat Completions et identifiant de modèle | Adaptateur de chat. |
| `decision(resource, model=...)` | Ressource Decisions et identifiant de modèle | Vérificateur de choix. |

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

Vérifiez les appels de fonctions et les réponses de vérification sur votre point de terminaison. Les réponses typées exigent aussi la prise en charge de JSON Schema. Vérifiez les formats de fichier, le suivi de la consommation et l’annulation pour chaque point de terminaison. La compatibilité avec Chat ne garantit pas la disponibilité de Decisions.

Les [tests de transport](../../test/providers.py) utilisent les SDK officiels avec des réponses locales.

## Prise en charge des points de terminaison Decisions

Utilisez `create_openai(client).decision_model(id)` pour les points de terminaison Decisions compatibles avec OpenAI, dont Vercel AI Gateway. Utilisez un client asynchrone pour permettre l’annulation.

## Fournisseurs personnalisés

### Essayer un fournisseur sans clé API

Cet exemple hors ligne fonctionne sans compte fournisseur. Il répond à une seule question prédéfinie et refuse toutes les propositions à la vérification.

```python
from agent_inside import Agent, memory_storage

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

storage = memory_storage()
answer = await Agent(Hours()).run("When do you close?", storage=storage)
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### Implémenter `generate` et `review`

| Argument | Utilisé par | Signification |
| --- | --- | --- |
| `question` | Les deux | Message actuel de l’utilisateur. |
| `system` | Les deux | Instructions pour cet appel. |
| `history` | Les deux | Conversation et résultats des outils dans l’ordre. |
| `files` | Les deux, facultatif | [Pièces jointes](../python/agent.md#attach-images-and-pdfs), liste vide par défaut. |
| `tools` | `generate` | Définitions des outils disponibles. |
| `output` | `generate`, facultatif | Schéma de réponse demandé, absent pour le texte ordinaire. |
| `proposal` | `review` | Proposition à évaluer. |
| `description` | `review` | Description fournie pour la vérification. |
| `brief`, `verdict_request` | Vérification étendue | Contexte et consignes de décision supplémentaires si pris en charge. |

Avec un fournisseur réel, transmettez les instructions système, la question, l’historique et les [fichiers](../python/agent.md#attach-images-and-pdfs) à chaque appel concerné. Excluez les données privées de l’application des requêtes au modèle.

| Méthode | Valeur de retour |
| --- | --- |
| `generate` | `{"text": "..."}` ou `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Ne déclarer que les outils fournis. Si `output` est présent, placer le JSON conforme au schéma dans `text`. |
| `review` | Verdict demandé par `system` sur la proposition et sa description. Renvoyer `None` si la vérification échoue. Même acceptée, une proposition reste soumise aux approbations humaines requises. |

Renvoyez chaque valeur avec le total de jetons de l’appel. Utilisez `None` si la consommation est inconnue. Un tour avec budget s’arrête si la consommation requise manque. Laissez l’annulation de tâche se propager dans le client asynchrone. Voir les [scénarios de fournisseur simulé](../../test/model.py).
