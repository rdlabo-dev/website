---
title: "Modèles · Python"
sourceRevision: a545e25fb84fa9c2145dbc66930fc9de9f48468ef11d701b65c32b1502de69ed
---

Pour les outils, utilisez un modèle prenant en charge les appels de fonctions. Par défaut, le même modèle évalue les appels proposés.

## Connecter un modèle

Définissez `OPENAI_API_KEY` sur le serveur. Installez `openai` en plus de `agent-inside`. Cet exemple utilise votre outil `tables` existant. L’appel à `ask` entraîne des requêtes payantes.

```python
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def ask(question):
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        return await agent.run(question)
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[Fichiers et réponses typées](inputs.md) · [Contexte de la requête](../guides/context.md)

## Changer de connexion

| Fournisseur | Connexion |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Point de terminaison compatible](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Utiliser un client Chat Completions configuré |
| Workers AI | [Point de terminaison du compte Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` utilise Chat Completions. Pour un point de terminaison compatible, configurez d’abord l’URL de base et la clé API du client. Pour une fonction autonome comme `acompletion` de LiteLLM, importez `chat` depuis `agent_inside.providers`.

Pour connecter le même adaptateur à un service Chat Completions, passez l’URL de base de son API à la création du client.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Fermez le client après usage. Vérifiez les appels de fonctions et les réponses du vérificateur avec le point de terminaison cible. Les réponses typées exigent aussi la prise en charge des schémas JSON. Vérifiez les formats de fichiers, les décomptes et l’annulation pour chaque connexion. Une route de chat compatible ne fournit pas à elle seule de point de terminaison Decisions.

Les fonctionnalités varient selon le modèle et le point de terminaison. Les [tests de transport](../../test/providers.py) utilisent les SDK officiels avec des réponses locales.

## Choisir un évaluateur distinct

Pour évaluer les appels proposés avec Google, installez `google-genai` et définissez `GEMINI_API_KEY` en plus de `OPENAI_API_KEY`. Cet exemple utilise votre outil `tables`. L’appel à `ask` entraîne des requêtes payantes.

```python
from openai import AsyncOpenAI
from google import genai
from agent_inside import Agent
from agent_inside.providers import create_google, create_openai

async def ask(question):
    async with AsyncOpenAI() as client, genai.Client().aio as gemini:
        model = create_openai(client)("gpt-4.1")
        google = create_google(gemini)
        reviewer = google("gemini-2.5-flash")
        agent = Agent(model, reviewer=reviewer, tools=[tables])
        return await agent.run(question)
```

La vérification partage le budget du tour. Le vérificateur voit les descriptions des arguments et, pour les consultations multi-outils, les noms et champs des autres lectures autorisées. Par défaut, les modifications exigent toujours une [approbation humaine](../guides/approval.md).

### Modèles de décision

Pour évaluer du texte, remplacez l’affectation de `reviewer` ci-dessus par `reviewer = google.decision_model("gemini-decision-2")`. L’agent fournit les questions et vérifie les réponses.

Utilisez `create_openai(client).decision_model(id)` pour les points de terminaison Decisions compatibles avec OpenAI, y compris Vercel AI Gateway. Utilisez un client asynchrone pour permettre l’annulation. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Un service de choix purement textuel ne peut vérifier les pièces jointes. Si des outils sont visibles, le SDK refuse les fichiers avant la génération. Choisissez un vérificateur compatible avec les formats ou posez une question sans outils.

Les fonctions utilitaires des fournisseurs se trouvent dans `agent_inside.providers`.

| Appel | Entrées requises | Valeur de retour |
| --- | --- | --- |
| `create_openai(client)` | Client OpenAI asynchrone | Fournisseur avec chat et `decision_model(model)`. |
| `create_google(client)` | Client Google asynchrone | Fournisseur avec chat et `decision_model(model)`. |
| `chat(create, model=...)` | Fonction Chat Completions et identifiant de modèle | Adaptateur de chat. |
| `decision(resource, model=...)` | Ressource Decisions et identifiant de modèle | Vérificateur de choix. |

## Connexions personnalisées

| Argument | Utilisé par | Signification |
| --- | --- | --- |
| `question` | Les deux | Message actuel de l’utilisateur. |
| `system` | Les deux | Instructions pour cet appel. |
| `history` | Les deux | Conversation et résultats des outils dans l’ordre. |
| `files` | Les deux, facultatif | [Pièces jointes](inputs.md#files), liste vide par défaut. |
| `tools` | `generate` | Définitions des outils disponibles. |
| `output` | `generate`, facultatif | Schéma de réponse demandé, absent pour le texte ordinaire. |
| `proposal` | `review` | Proposition à évaluer. |
| `description` | `review` | Description fournie pour la vérification. |
| `brief`, `verdict_request` | Vérification étendue | Contexte et consignes de décision supplémentaires si pris en charge. |

Cet exemple hors ligne teste le SDK sans compte fournisseur. Il répond à une question fixe et refuse de vérifier les propositions.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 pm."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 pm."
```

Pour une connexion réelle, transmettez les instructions système fournies, la question, l’historique et les [fichiers](inputs.md#files) à chaque appel concerné. Excluez le contexte privé de l’application des requêtes au modèle.

| Méthode | Valeur à renvoyer |
| --- | --- |
| `generate` | `{"text": "..."}` ou `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Ne déclarer que les outils fournis. Si `output` est présent, placer le JSON conforme au schéma dans `text`. |
| `review` | Verdict demandé par `system` sur la proposition et sa description. Renvoyer `None` si la vérification échoue. Même acceptée, une proposition reste soumise aux approbations humaines requises. |

Renvoyez chaque valeur avec le total de jetons de l’appel. Utilisez `None` si la consommation est inconnue. Un tour avec budget s’arrête si la consommation requise manque. Laissez l’annulation de tâche se propager dans le client asynchrone. Voir les [scénarios de fournisseur simulé](../../test/model.py).
