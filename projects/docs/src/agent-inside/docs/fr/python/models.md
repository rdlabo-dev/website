---
title: "Modèles · Python"
sourceRevision: 6375854aef337654d2d8439737868ab49d694975d33dd30a5e9b794b1a052b63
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

L’évaluation partage le budget du tour. L’évaluateur voit les descriptions des arguments et, pour les recherches impliquant plusieurs outils, les noms et les champs des autres lectures autorisées. Les modifications nécessitent toujours une [approbation humaine](../guides/approval.md).

### Modèles de décision

Pour évaluer du texte, remplacez l’affectation de `reviewer` ci-dessus par `reviewer = google.decision_model("gemini-decision-2")`. L’agent fournit les questions et vérifie les réponses.

Utilisez `create_openai(client).decision_model(id)` pour les points de terminaison Decisions compatibles avec OpenAI, y compris Vercel AI Gateway. Utilisez un client asynchrone pour permettre l’annulation. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Un service de choix limité au texte ne peut pas évaluer les pièces jointes. Si des outils sont visibles, le SDK refuse les fichiers avant la génération. Choisissez un évaluateur compatible avec les formats fournis ou posez une question sans outils. Pour les connexions personnalisées, implémentez `generate` et `review`. Voir les [tests des modèles](../../test/model.py).
