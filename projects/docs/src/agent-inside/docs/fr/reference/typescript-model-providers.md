---
title: "Fournisseurs de modèles (TypeScript)"
sourceRevision: efeec42f171928d70b81b16a310e6bc6fd8d65f5ee90513739f9a21e554f6e21
---

Dans `createAgent()`, affectez à `model` le modèle de langage renvoyé par le fournisseur. Vous pouvez utiliser les mêmes fonctions de création du fournisseur pour obtenir [un routeur et trois modèles](typescript-models.md#route-questions-by-difficulty).

## Changer de fournisseur

Remplacez `id` par l’identifiant de modèle utilisé par votre fournisseur.

| Fournisseur | Connexion |
| --- | --- |
| OpenAI | `openai(id)` de `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) de `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` de `ai` |
| Liaison Workers AI | `workersProvider(env.AI, gatewayId, id)` de `@agent-inside/core/cloudflare` |
| Point de terminaison compatible avec Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)` de `@ai-sdk/openai` |
| LiteLLM | Faites pointer `createOpenAI({ baseURL, apiKey }).chat(id)` vers le point de terminaison compatible |

`openai(id)` utilise la Responses API. Utilisez `openai.chat(id)` pour les points de terminaison Chat Completions.

L’adaptateur de liaison Workers AI utilise l’API Responses via une passerelle configurée. Installez `@ai-sdk/openai`, fournissez votre liaison Workers AI et l’identifiant de la passerelle, puis utilisez un identifiant de modèle OpenAI tel que `gpt-4.1`.

### Vérifier les capacités du point de terminaison

Vérifiez la prise en charge des appels d’outils, des formats de fichiers, des relevés de consommation et des réponses typées sur chaque point de terminaison. Un routeur dédié a seulement besoin de générer du texte pour renvoyer un niveau et un score de confiance au format JSON. Les [tests de transport](../../test/providers.mjs) utilisent les SDK officiels avec des réponses locales.
