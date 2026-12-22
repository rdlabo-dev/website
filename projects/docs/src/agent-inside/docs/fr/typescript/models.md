---
title: "Modèles et sorties structurées"
sourceRevision: f62d173662f042898ea5241aa27ccb73aead8806e5923651f9b33535c44f6067
---

Par défaut, le modèle évalue aussi les appels proposés. Choisissez un modèle prenant en charge les appels de fonctions pour les outils. Cet exemple utilise `OPENAI_API_KEY` sur le serveur. L’appel à `run` entraîne des frais d’utilisation du modèle.

`npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4`

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model })
const reply = await agent.run('Translate "dinner" into Japanese.')
if (reply.finishReason === 'completed') console.log(reply.text)
```

Les exécutions de l’[agent](agent.md) et du fil acceptent les mêmes options.

## Envoyer une image

Fournissez les octets JPEG depuis l’application. Choisissez un modèle qui accepte les images.

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## Demander une réponse typée

Pour cet exemple, installez Zod avec `npm install zod@^4.5.4`.

Utilisez `output` pour la réponse finale du modèle. Le schéma de résultat de l’outil décrit les données du service. Pour une compatibilité étendue, utilisez un objet dont tous les champs sont obligatoires et qui refuse les propriétés supplémentaires.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Vous pouvez combiner `files` et `output` dans un même appel. Vérifiez les interruptions avant d’utiliser la sortie. Les reçus proviennent du service et ne déclenchent jamais de nouvelle génération. Si une réponse typée est invalide, le moteur réessaie une fois de produire uniquement la réponse dans la limite du budget restant. Les réponses invalides ne sont jamais enregistrées. Même un JSON valide peut contenir des faits inexacts.

## Envoyer plusieurs fichiers

Transmettez ensemble les images, les fichiers audio et les documents dans l’ordre voulu. Utilisez `File`, une valeur typée `Blob` ou `{ mediaType, data: Uint8Array, filename? }`.

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

Avant d’appeler le SDK, contrôlez dans l’application le nombre de fichiers, leur taille et le contenu autorisé. Vérifiez que le modèle et l’évaluateur acceptent tous les formats fournis. Avec des pièces jointes, un avertissement de fonctionnalité non prise en charge par AI SDK arrête le tour, car il peut signaler qu’un fichier manque.

La génération et l’évaluation reçoivent les fichiers à chaque inférence du tour. Le fil conserve le dialogue, qui peut contenir des détails déduits des fichiers. Il ne conserve jamais les pièces jointes elles-mêmes. Fournissez-les à nouveau si nécessaire. Le point de terminaison de chat JSON n’accepte que du texte.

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

## Fournir des données de l’application pour un tour

Conservez les services privés et les droits dans `context`. Pour montrer la sélection actuelle au modèle, transmettez uniquement les champs publics nécessaires.

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

| Objectif | Données à fournir |
| --- | --- |
| Donner des règles fiables au modèle | `instructions`, par exemple `"Quote in JPY"` |
| Partager des données pour cette requête | `ephemeral`, par exemple l’établissement actuel |
| Fournir votre propre conversation à `agent.run()` | `prior`, des paires ordonnées comme `[["Dinner?", "How many guests?"]]` |

Les consignes sérialisées, y compris `instructions`, sont limitées à 64 Kio. Les données de l’écran et la conversation antérieure sont limitées ensemble à 16 Kio. La requête complète au modèle, définitions des outils comprises, doit aussi tenir dans 64 Kio avant l’ajout des pièces jointes. La génération et l’évaluation ont accès à ces données. Le stockage ne copie pas les champs dans l’historique, mais les réponses et les propositions peuvent les reprendre. Les fils et HTTP utilisent leur propre historique. Définissez `instructions` et `ephemeral` dans l’appel à `handle` côté serveur. Le corps de la requête client ne peut pas les définir.

## Choisir un évaluateur distinct

Avec vos valeurs `model` et `tools` existantes, passez un second modèle dans `reviewer`. Les deux modèles partagent le budget du tour. L’évaluateur voit les descriptions des arguments fournis et, pour les recherches faisant intervenir plusieurs outils, les noms et champs des autres lectures autorisées. Les modifications exigent toujours une approbation humaine. Pour Google, installez `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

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

Les services de décision par questions à choix multiples ne peuvent pas évaluer les pièces jointes. Si un outil est visible et que ce service ne traite que du texte, le SDK refuse les fichiers avant la génération. Les questions avec fichiers sans outils restent possibles. Préférez un évaluateur prenant en charge tous les formats fournis. Pour les connexions personnalisées, implémentez la méthode `doGenerate` d’AI SDK.
