---
title: "Modèles · TypeScript"
sourceRevision: e639deee34d257d7a4dd016117b860953f7d9fae6ac79a97c14e78bf76cffc5e
---

Pour les outils, utilisez un modèle prenant en charge les appels de fonctions. Par défaut, le même modèle évalue les appels proposés.

## Connecter un modèle

Définissez `OPENAI_API_KEY` sur le serveur. Installez `@ai-sdk/openai@4` en plus de `@agent-inside/core`. Cet exemple utilise votre outil `tables` existant.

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

Passez un second modèle dans `reviewer` pour évaluer les appels proposés. Il partage le budget du tour et peut voir les descriptions des arguments. Pour les recherches impliquant plusieurs outils, il voit aussi les noms et champs des autres lectures autorisées. Les modifications exigent toujours une [approbation humaine](../concepts/approval.md). Pour Google, installez `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

### Modèles de décision

Pour évaluer du texte, vous pouvez utiliser un modèle de décision dédié. L’agent fournit les questions et vérifie les réponses.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript accepte les modèles de décision AI SDK v4 qui prennent en charge les questions à choix et exposent la réponse de décision initiale, notamment OpenAI, Google et AI Gateway. Pour Claude, utilisez un modèle de langage classique. Une évaluation incomplète ou refusée arrête le tour sans changer de modèle.

Pour une connexion TypeScript existante, vous pouvez aussi utiliser ces adaptateurs.

| Module d’importation | Valeur à passer dans `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` avec la ressource Decisions du SDK OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Avec une liaison Workers AI et une passerelle configurée, installez `@ai-sdk/openai` pour l’adaptateur Responses. Importez `workersProvider` depuis `@agent-inside/core/cloudflare` et passez `workersProvider(env.AI, gatewayId, 'gpt-4.1')` dans `model`. Cette configuration associe la génération OpenAI à l’évaluation Workers Jev. Un paramètre `reviewer` explicite remplace ce choix.

Un service de choix limité au texte ne peut pas évaluer les pièces jointes. Si des outils sont visibles, le SDK refuse les fichiers avant la génération. Choisissez un évaluateur compatible avec les formats fournis ou posez une question sans outils. Pour une connexion personnalisée, implémentez la méthode `doGenerate` d’AI SDK.
