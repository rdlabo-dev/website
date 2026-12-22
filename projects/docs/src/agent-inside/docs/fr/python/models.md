---
title: "Modèles · Python"
sourceRevision: 28241c43a8ec656128675b38002f87a0d2e23c8e30a6df17b2e81715dcf32d81
---

Pour les outils, utilisez un modèle prenant en charge les appels de fonctions. Par défaut, le même modèle évalue les appels proposés.

## Connecter un modèle

Définissez `OPENAI_API_KEY` sur le serveur. Installez `openai` en plus de `agent-inside`. Utilisez un gestionnaire asynchrone et gardez le client ouvert pendant l’utilisation de l’agent. Cet exemple réutilise votre outil `tables`. L’appel à `ask` envoie des requêtes payantes.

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
| OpenAI | `openai(id)` |
| Anthropic | [Point de terminaison compatible](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | Créer le fournisseur avec `create_google(client)`, puis appeler `google(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Utiliser un client Chat Completions configuré |
| Workers AI | [Point de terminaison du compte Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` utilise Chat Completions. Pour un point de terminaison compatible, configurez d’abord l’URL de base et la clé API du client. Pour une fonction autonome comme `acompletion` de LiteLLM, importez `chat` depuis `agent_inside.providers`.

Les fonctionnalités varient selon le modèle et le point de terminaison. Les [tests de transport](../../test/providers.py) utilisent les SDK officiels avec des réponses locales.

## Choisir un évaluateur distinct

Passez un second modèle dans `reviewer` pour évaluer les appels proposés. Il partage le budget du tour et peut voir les descriptions des arguments. Pour les recherches impliquant plusieurs outils, il voit aussi les noms et champs des autres lectures autorisées. Les modifications exigent toujours une [approbation humaine](../concepts/approval.md). Pour Google, installez `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

### Modèles de décision

Un modèle de décision dédié peut évaluer du texte. L’agent fournit les questions et vérifie les réponses. Gardez le contexte du client ouvert pendant l’exécution de l’agent.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Utilisez `openai.decision_model(id)` pour les points de terminaison Decisions compatibles OpenAI, y compris Vercel AI Gateway. Utilisez un client asynchrone pour permettre l’annulation. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Un service de choix limité au texte ne peut pas évaluer les pièces jointes. Si des outils sont visibles, le SDK refuse les fichiers avant la génération. Choisissez un évaluateur compatible avec les formats fournis ou posez une question sans outils. Pour les connexions personnalisées, implémentez `generate` et `review`. Voir les [tests des modèles](../../test/model.py).
