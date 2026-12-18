---
title: "Chat Completions compatible avec OpenAI"
sourceRevision: b3bdca661485e17b8690414c7bad1ca9a3a928c48d53590d8b8dc65d260563a5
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

Utilisez `createAgent({ model, reviewer })` pour connecter deux modèles directs. Chacun peut utiliser sa propre racine d'API, son identifiant de modèle et ses identifiants. Ne choisissez qu'un critère d'évaluation fiable qui peut recevoir la question, la conversation et la preuve. Pour l'entrée racine, migrez `createAgent({ provider })` vers `createAgent({ model: provider })`. La vieille clé est rejetée. Pour une connexion à niveaux, utilisez `createAgent({ model, models: { routine: 'small', reasoning: 'medium', advanced: 'large' } })` avec des ID déclarés par cette connexion.

Pour les décisions intégrées, un modèle efficace unique saute la prédiction de difficulté lorsqu'il n'y a pas de questions de routage supplémentaires. Une réponse simple prend maintenant deux demandes, génération et examen. Lire la sélection, les contraintes, la classification explicite et le routage multi-modèle conservent leurs classificateurs.

### Migrer les vérificateurs indépendants

La classification reste maintenant sur la connexion principale, même si un examinateur distinct avait l'habitude de recevoir ces demandes. Vérifiez que le paramètre principal peut recevoir les questions de routage et leur contexte. Un classificateur explicite fonctionne même avec un modèle. La chaîne de niveau de connexion `reviewer` sélectionne un modèle sur ce même paramètre pour la classification et l'examen par défaut. Un `reviewer` de niveau agent ne remplace que l'examen, en utilisant son propre paramètre et ses propres références.

Pour nécessiter une classification, passez `decide` à `defineProvider` ou fournissez une connexion directe à `{ models, jev, transport }`. La diffusion d'une connexion intégrée et l'emballage ou le remplacement de sa `jev` préserve la politique de routage intégrée. Si vous avez déjà remplacé `jev` de cette façon pour forcer la classification, enregistrez-la comme `decide`.

La révision est toujours indépendante. Un verdict manquant ne devient jamais accepté.

Pour les diagnostics côté serveur, inspectez `result.usage.calls` par étape. Une défaillance peut inclure `failure` et `retryAfterMs`. Un délai est informatif et n'autorise pas la réessayer d'un tour entier. Vérifiez l'état du terminal avant d'afficher une réponse.
