---
title: "Modèles · TypeScript"
sourceRevision: 3c2836fa9699280c6b26b77ba8575695c60f7a8ac357d7fe1b3ee53144be6566
---

Pour les outils, utilisez un modèle prenant en charge les appels de fonctions. Par défaut, le même modèle évalue les appels proposés.

## Connecter un modèle

Définissez `OPENAI_API_KEY` sur le serveur. Installez `@ai-sdk/openai` en plus de `@agent-inside/core`. Cet exemple utilise votre outil `tables` existant.

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[Fichiers et réponses typées](inputs.md) · [Contexte de la requête](../guides/context.md)

## Changer de connexion

Utilisez un modèle `LanguageModelV4` d’AI SDK.

| Fournisseur | Connexion |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [Fournisseur du Playground](../../playground) |
| Vercel | `gateway(id)` de `ai` |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | Utiliser un point de terminaison compatible configuré |

`openai(id)` utilise la Responses API. Utilisez `openai.chat(id)` pour les points de terminaison Chat Completions.

Les fonctionnalités varient selon le modèle et le point de terminaison. Les [tests de transport](../../test/providers.mjs) utilisent les SDK officiels avec des réponses locales.

## Choisir un évaluateur distinct

Pour évaluer les appels proposés avec Google, installez `@ai-sdk/google` et définissez `GOOGLE_GENERATIVE_AI_API_KEY` en plus de `OPENAI_API_KEY`. Cet exemple utilise votre outil `tables`.

```ts
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'
import { google } from '@ai-sdk/google'

const model = openai('gpt-4.1')
const reviewer = google('gemini-2.5-flash')
const agent = createAgent({ model, reviewer, tools: { tables } })
```

La vérification partage le budget du tour. Le vérificateur voit les descriptions des arguments et, pour les consultations multi-outils, les noms et champs des autres lectures autorisées. Par défaut, les modifications exigent toujours une [approbation humaine](../guides/approval.md).

### Modèles de décision

Pour évaluer du texte, remplacez l’affectation de `reviewer` ci-dessus par `const reviewer = google.decisionModel('gemini-decision-2')`. L’agent fournit les questions et vérifie les réponses.

TypeScript accepte les modèles de décision AI SDK v4 qui prennent en charge les questions à choix et exposent la réponse de décision initiale, notamment OpenAI, Google et AI Gateway. Pour Claude, utilisez un modèle de langage classique. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Pour une connexion TypeScript existante, vous pouvez aussi utiliser ces adaptateurs.

| Module d’importation | Valeur à passer dans `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` avec la ressource Decisions du SDK OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Avec une liaison Workers AI et une passerelle configurée, installez `@ai-sdk/openai` pour l’adaptateur Responses. Importez `workersProvider` depuis `@agent-inside/core/cloudflare` et passez `workersProvider(env.AI, gatewayId, 'gpt-4.1')` dans `model`. Cette configuration associe la génération OpenAI à l’évaluation Workers Jev. Un paramètre `reviewer` explicite remplace ce choix.

Un service de choix limité au texte ne peut pas évaluer les pièces jointes. Si des outils sont visibles, le SDK refuse les fichiers avant la génération. Choisissez un évaluateur compatible avec les formats fournis ou posez une question sans outils. Pour une connexion personnalisée, implémentez la méthode `doGenerate` d’AI SDK.

### Fournisseurs de décisions personnalisés

Un `DecisionProvider` reçoit un objet d’entrée et un `AbortSignal` facultatif. Renvoyez une promesse contenant la décision.

| Champ | Type | Sens | Signification |
| --- | --- | --- | --- |
| `instructions` | string | Entrée | Instructions de vérification. |
| `messages` | LanguageModelV4Prompt | Entrée | Conversation à vérifier. |
| `criteria` | Dictionnaire de chaînes | Entrée | Choix autorisés et critères associés. |
| `choice` | string ou `null` | Sortie | Clé choisie ou résultat non concluant. |
| `tokens` | number | Sortie facultative | Consommation totale pour cette vérification. |
