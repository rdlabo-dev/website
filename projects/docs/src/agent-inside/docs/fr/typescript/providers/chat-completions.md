---
title: "Chat Completions compatible avec OpenAI"
sourceRevision: b4c31278096f8ddb35c85584f9f3395984f700781ad51bf79b2e1a906a30d0bc
---

Gardez `tools` de la [recherche de tables](../README.md#ask-about-a-table) accessible dans la portée actuelle et configurez la connexion au modèle avec votre propre point de terminaison.

Connectez un modèle de texte qui prend en charge les appels de fonctions, la sélection forcée des fonctions et les commandes d'appels parallèles. Fournissez une racine API de confiance, y compris sa version. L'adaptateur ajoute `/chat/completions`. Utilisez HTTPS pour les services distants.

```ts
import { createAgent } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';

const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  model: process.env.OPENROUTER_MODEL!,
});
const agent = createAgent({ model, tools });
const result = await agent.run('A table for four tonight?');
console.log(result.finishReason, result.text, result.usage.totalTokens);
```

L'adaptateur TypeScript utilise fetch et le contrat de fournisseur direct existant. Il ne nécessite aucun client AI SDK ou OpenRouter.

- Tous les niveaux de génération utilisent le modèle configuré. Les examens utilisent des requêtes distinctes pour le même paramètre. Le modèle optionnel `reviewer` gère également les décisions de routage TypeScript. Il reçoit les preuves nécessaires pour chaque décision.
- TypeScript utilise des fonctions de terminal pour les réponses finales. L'agent runtime gère l’exécution et l'autorisation. Un verdict d'examinateur ne peut pas approuver un écrit.
- Les requêtes ne sont pas en continu. TypeScript fait avancer le signal d'interruption et utilise `max_completion_tokens` lorsqu'une limite de sortie est configurée. Le paramètre doit supporter ce champ pour faire respecter la limite.
- L'utilisation comprend la génération et la revue. Les chiffres manquants ou les prix peuvent laisser des totaux inconnus.
- Conservez le contrôle de la raison de finition de l'agent. Une réponse de modèle individuelle avec `finish_reason: "tool_calls"` est une étape intermédiaire.

## Choisir un vérificateur

Choisissez les modèles sur la connexion. Les points de terminaison d’évaluation peuvent recevoir la question, la conversation et les preuves. Utilisez uniquement ceux autorisés à traiter ces données.

### Migrer les évaluateurs indépendants

Pour rediriger uniquement les évaluations vers un second préréglage de connexion directe, composez les connexions avant d'appeler `createAgent`. Conservez la classification sur la connexion principale.

```js
const main = primary(primary.models);
const judge = secondary(secondary.models);
const model = {
  ...main,
  models: primary.models,
  jev: input => input.questions.review ? judge.jev(input) : main.jev(input),
};
const agent = createAgent({ model, tools });
```

Pour nécessiter une classification, passez `decide` à `defineProvider` ou fournissez une connexion directe à `{ models, jev, transport }`. La diffusion d'une connexion intégrée et l'emballage ou le remplacement de sa `jev` préserve la politique de routage intégrée. Si vous avez déjà remplacé `jev` de cette façon pour forcer la classification, enregistrez-la comme `decide`.

La révision est toujours indépendante. Un verdict manquant ne devient jamais accepté.

Pour les diagnostics côté serveur, inspectez `result.usage.calls` par étape. Une défaillance peut inclure `failure` et `retryAfterMs`. Un délai est informatif et n'autorise pas la réessayer d'un tour entier. Vérifiez l'état du terminal avant d'afficher une réponse.
