---
title: "Cloudflare AI"
sourceRevision: f316611107f363359f60bba321389dce52f4d956c365bdf7d4a52cdbd1a721c5
---

Utilisez la liaison AI de votre Worker avec `tools` de la [recherche de tables](../README.md#ask-about-a-table).

## Liaison directe

Passez la connexion Workers comme modèle d'agent. Installez `zod@^4.5.4` pour la liaison Workers AI. Elle valide la réponse du fournisseur sans AI SDK. Configurez la liaison `AI` de votre worker et `GATEWAY_ID`, puis activez Jev sur la passerelle. La liaison gère la classification, la génération et la révision.

```js
import { createAgent } from '@agent-inside/core';
import { workersProvider } from '@agent-inside/core/cloudflare';

// À l'intérieur du gestionnaire authentifié Worker, où env est disponible.
const model = workersProvider(env.AI, env.GATEWAY_ID);
const agent = createAgent({ model, tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens);
```

Gardez les importations à la portée du module et exécutez l'exemple à l'intérieur de votre gestionnaire. Remplacez l'échantillon d'installation par un service autorisé et [champ d'application du stockage](../conversations.md#continue-a-thread) pour les suivis. Utilisez `turn.text` pour l'affichage. Configurez un [Réponse](../conversations.md#actions-and-existing-tools) pour formater une écriture réussie.

Pour éviter la dépendance AI SDK entièrement, utilisez le [gestionnaire de travail direct](../../../examples/typescript/worker.mjs) avec `createAgent` et Zod 4. L'application restaurant utilise un [schéma de requête personnalisé et lectures scoped](../tools.md#define-tools-that-share-a-scope) sur le même transport des Workers.

Le préréglage direct utilise `gpt-6-luna`, `gpt-6.1-terra` et `gpt-6.2-astra`. Votre passerelle doit avoir accès aux modèles sélectionnés. Surpasser n'importe quel niveau avec `models: { routine: 'your-model-id' }` en utilisant un ID sans le préfixe `openai/`. Pour les organismes de requête personnalisés, utilisez le [exemple d'écran](../screen.md#use-a-custom-request-and-propose-screen-actions). Les limites de sortie par défaut sont de 1 200 tokens pour la routine et de 2 400 pour les autres niveaux. Surpasser `maxOutputTokens` ou fournir par modèle `settings` si nécessaire.

L'application restaurant passe un délai absolu et résout le contexte d'outil privé après vérification de l'adhésion. Le cœur gère JSON, streaming et livraison de points de contrôle. L'application sélectionne son format HTTP accepté et cartographie les erreurs d'application.

## Utiliser le gestionnaire avec Hono

Dans un Hono Worker existant, copiez [worker.mjs](../../../examples/typescript/worker.mjs) à côté de votre point d'entrée. Installez Core et `zod@^4.5.4` et configurez la liaison directe ci-dessus. Enregistrez cette route après votre middleware d'authentification. Le middleware doit définir `readStock` à une fonction globée à l'utilisateur actuel et magasinez. Laissez le corps de la requête non lu pour le gestionnaire.

```js
import { answerStock } from './worker.mjs';

app.post('/stock', (c) => answerStock(c.env, c.req.raw, c.get('readStock')));
```

Envoyez un JSON POST avec `{"message":"How many red bottles?"}` et lisez `data.message` en cas de succès. La route en direct utilise Workers AI. Pour vérifier le gestionnaire hors ligne depuis la racine du dépôt après `npm ci`, exécutez `node --test sdk/typescript/core/test/worker.test.mjs`. Le test fournit une fausse liaison et vérifie que les identifiants d'appel invalides empêchent les lectures d'inventaire.

## Variante avec identifiants HTTP

Ce Worker utilise sa liaison AI pour [Jev](https://developers.cloudflare.com/ai/models/typesafe/jev-1.14.0/) et le [Workers AI Chat Completions paramètre](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) pour la génération de réponses. Le fournisseur AI SDK gère le format de fil. Ce chemin utilise à la fois une liaison et des identifiants HTTP. [L'application restaurant](#direct-binding) utilise la liaison pour les deux.

## Configuration du Worker

Installez Core et les dépendances de l'hôte.

```sh
npm install @agent-inside/core 'ai@^6.0.191' 'zod@^4.5.4' @ai-sdk/openai-compatible@2.0.96
```

Ajoutez la fixation à votre `wrangler.toml` Worker:

```toml
[ai]
binding = "AI"
```

Définir `ACCOUNT_ID` et `GATEWAY_ID` dans l'environnement Worker. Configurez `AI_TOKEN` comme un secret Worker avec l'accès Workers AI. Activez Jev sur la passerelle et choisissez trois identifiants de modèles d'appel d'outils disponibles dans `ROUTINE_MODEL`, `REASONING_MODEL` et `ADVANCED_MODEL`. Par exemple, [Lama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) prend en charge les appels de fonctions.

## Code de l’application

Appelez `ask` dans un gestionnaire authentifié avec vos outils autorisés, stockage durable et une session de confiance. Gardez le `threadId` retourné dans cette session après un tour réussi.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { workersJev } from '@agent-inside/core/cloudflare';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export function ask(env, question, storage, session, tools) {
  const chat = createOpenAICompatible({
    name: 'workers-ai',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/ai/v1`,
    apiKey: env.AI_TOKEN,
  });
  const agent = createAgent({
    model: aiSdk({ model: chat, jev: workersJev(env.AI, env.GATEWAY_ID) }, {
      routine: env.ROUTINE_MODEL,
      reasoning: env.REASONING_MODEL,
      advanced: env.ADVANCED_MODEL,
    }),
    tools,
    storage,
  });
  return agent.run(question, { scope: [session.tenantId, session.userId], threadId: session.threadId });
}
```

L'assistant de liaison appelle `typesafe/jev-1.14.0` et normalise l'utilisation. Il désactive les journaux de passerelle et les caches pour ces décisions et définit un délai de requête de 1800 ms. Une classification non disponible sélectionne le raisonnement. Un examen non disponible ne peut approuver une mesure ou une réponse. L'exécution lit d'abord le coût de la réponse. En cas d'absence, il attend jusqu'à 150 ms pour un journal de passerelle correspondant lorsque la réponse inclut un identifiant de log et que la liaison prend en charge la recherche. Il n'autorise jamais l'enregistrement. Si aucun montant n'est disponible, [taux](../usage.md#usage-and-cost) optionnel peut fournir des estimations pour Jev et chaque modèle de réponse. Sans ventilation complète, `usage.cost` est `null`.
