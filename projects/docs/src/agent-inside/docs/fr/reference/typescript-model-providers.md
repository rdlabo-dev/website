---
title: "Fournisseurs de modèles (TypeScript)"
sourceRevision: 60e42fb1bcc119c222d20048362be9429661c4cd032fdd34aae1123ca322a459
---

Dans `createAgent()`, affectez à `model` le modèle de langage renvoyé par le fournisseur. Vous pouvez passer un modèle ou une fonction de vérification comme `reviewer`. Consultez la référence Core pour les [types de modèles et l’ordre de sélection du vérificateur](typescript-models.md).

## Changer de fournisseur

Remplacez `id` par l’identifiant de modèle utilisé par votre fournisseur.

| Fournisseur | Connexion |
| --- | --- |
| OpenAI | `openai(id)` de `@ai-sdk/openai` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js) de `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)` de `ai` |
| Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)` de `@ai-sdk/openai` |
| LiteLLM | Faites pointer `createOpenAI({ baseURL, apiKey }).chat(id)` vers le point de terminaison compatible |

`openai(id)` utilise la Responses API. Utilisez `openai.chat(id)` pour les points de terminaison Chat Completions.

### Vérifier les capacités du point de terminaison

Vérifiez la prise en charge des appels d’outils, des formats de fichier et des réponses typées sur votre point de terminaison. Les [tests de transport](../../test/providers.mjs) utilisent les SDK officiels avec des réponses locales.

## Prise en charge des points de terminaison Decisions

TypeScript accepte les modèles de décision AI SDK v4 qui traitent des questions à choix multiple et exposent la décision brute, notamment OpenAI, Google et AI Gateway. Pour Claude, utilisez un modèle de langage classique.

Vous pouvez aussi passer ces adaptateurs de services de décision existants comme `reviewer`.

| Module d’importation | Valeur de `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` avec la ressource Decisions du SDK OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

L’adaptateur Workers AI Responses exige une liaison Workers AI, une passerelle configurée et `@ai-sdk/openai`. Importez `workersProvider` depuis `@agent-inside/core/cloudflare` et passez `workersProvider(env.AI, gatewayId, 'gpt-4.1')` comme `model`. OpenAI assure la génération et Workers Jev la vérification.

## Fournisseurs de décision personnalisés

Une fonction [`DecisionProvider`](@agent-inside.core.md#decisionprovider) accepte un objet d’entrée et un paramètre `AbortSignal` facultatif et renvoie une promesse dont la valeur est la décision.

| Champ | Type | Sens | Signification |
| --- | --- | --- | --- |
| `instructions` | string | Entrée | Instructions de vérification. |
| `messages` | LanguageModelV4Prompt | Entrée | Conversation à vérifier. |
| `criteria` | Dictionnaire de chaînes | Entrée | Choix autorisés et critères associés. |
| `choice` | string ou `null` | Sortie | Clé choisie ou résultat non concluant. |
| `tokens` | number | Sortie facultative | Consommation totale pour cette vérification. |
