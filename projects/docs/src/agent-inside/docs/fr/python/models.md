---
title: "Modèles et sorties structurées"
sourceRevision: 389830caf3dd45e5fc608fc88312c5e487d3ea7bdad7d540a96313fd289e5a53
---

Par défaut, le modèle évalue aussi les appels proposés. Choisissez un modèle prenant en charge les appels de fonctions pour les outils. Cet exemple utilise `OPENAI_API_KEY` sur le serveur. L’appel à `run` entraîne des frais d’utilisation du modèle.

`python -m pip install agent-inside==0.3.0 openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        model = openai("gpt-4.1")
        agent = Agent(model)
        reply = await agent.run('Translate "dinner" into Japanese.')
        if reply.finish_reason == "completed":
            print(reply.text)

asyncio.run(main())
```

Les exécutions de l’[agent](agent.md) et du fil acceptent les mêmes options. Utilisez un gestionnaire asynchrone avec un client ouvert.

## Envoyer une image

Fournissez les octets JPEG depuis l’application. Choisissez un modèle qui accepte les images.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Demander une réponse typée

Utilisez `output` pour la réponse finale du modèle. Le schéma de résultat de l’outil décrit les données du service. Pour une compatibilité étendue, utilisez un objet dont tous les champs sont obligatoires et qui refuse les propriétés supplémentaires.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Vous pouvez combiner `files` et `output` dans un même appel. Vérifiez les interruptions avant d’utiliser la sortie. Les reçus proviennent du service et ne déclenchent jamais de nouvelle génération. Si une réponse typée est invalide, le moteur réessaie une fois de produire uniquement la réponse dans la limite du budget restant. Les réponses invalides ne sont jamais enregistrées. Même un JSON valide peut contenir des faits inexacts.

## Envoyer plusieurs fichiers

Transmettez ensemble les images, les fichiers audio et les documents dans l’ordre voulu. Utilisez des paires composées du type MIME et des octets.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Avant d’appeler le SDK, contrôlez dans l’application le nombre de fichiers, leur taille et le contenu autorisé. Vérifiez que le modèle et l’évaluateur acceptent tous les formats fournis. L’adaptateur Chat Completions envoie les images, WAV, MP3 et PDF. L’adaptateur Google intègre les octets à la requête. Les limites du fournisseur s’appliquent toujours.

La génération et l’évaluation reçoivent les fichiers à chaque inférence du tour. Le fil conserve le dialogue, qui peut contenir des détails déduits des fichiers. Il ne conserve jamais les pièces jointes elles-mêmes. Fournissez-les à nouveau si nécessaire. Le point de terminaison de chat JSON n’accepte que du texte.

## Changer de connexion

Gardez le client du fournisseur ouvert pendant toute la durée de vie de l’agent.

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

## Fournir des données de l’application pour un tour

Conservez les services privés et les droits dans `context`. Pour montrer la sélection actuelle au modèle, transmettez uniquement les champs publics nécessaires.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

| Objectif | Données à fournir |
| --- | --- |
| Donner des règles fiables au modèle | `instructions`, par exemple `"Quote in JPY"` |
| Partager des données pour cette requête | `ephemeral`, par exemple l’établissement actuel |
| Fournir votre propre conversation à `agent.run()` | `prior`, des paires ordonnées comme `[["Dinner?", "How many guests?"]]` |

Les consignes sérialisées, y compris `instructions`, sont limitées à 64 Kio. Les données de l’écran et la conversation antérieure sont limitées ensemble à 16 Kio. La requête complète au modèle, définitions des outils comprises, doit aussi tenir dans 64 Kio avant l’ajout des pièces jointes. La génération et l’évaluation ont accès à ces données. Le stockage ne copie pas les champs dans l’historique, mais les réponses et les propositions peuvent les reprendre. Les fils et HTTP utilisent leur propre historique. Définissez `instructions` et `ephemeral` dans l’appel à `handle` côté serveur. Le corps de la requête client ne peut pas les définir.

## Choisir un évaluateur distinct

Avec vos valeurs `model` et `tools` existantes, passez un second modèle dans `reviewer`. Les deux modèles partagent le budget du tour. L’évaluateur voit les descriptions des arguments fournis et, pour les recherches faisant intervenir plusieurs outils, les noms et champs des autres lectures autorisées. Les modifications exigent toujours une approbation humaine. Pour Google, installez `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

Pour évaluer du texte, vous pouvez utiliser un modèle de décision dédié. L’agent fournit les questions et vérifie les réponses. Gardez le contexte du client ouvert pendant l’exécution de l’agent.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Utilisez `openai.decision_model(id)` pour les points de terminaison Decisions compatibles OpenAI, y compris Vercel AI Gateway. Utilisez un client asynchrone pour permettre l’annulation. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Les services de décision par questions à choix multiples ne peuvent pas évaluer les pièces jointes. Si un outil est visible et que ce service ne traite que du texte, le SDK refuse les fichiers avant la génération. Les questions avec fichiers sans outils restent possibles. Préférez un évaluateur prenant en charge tous les formats fournis. Pour les connexions personnalisées, implémentez `generate` et `review`. Voir les [tests des modèles](../../test/model.py).
