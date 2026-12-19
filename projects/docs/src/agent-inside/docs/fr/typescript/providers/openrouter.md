---
title: "OpenRouter"
sourceRevision: 0ecfcead85166b83f63ca22ed7abcb3f1f8c4eaa0fddfda388c4bd7dc3dab4e8
---

Pour la [recherche de tables](../README.md#ask-about-a-table), l’adaptateur direct peut gérer la génération et la vérification. La configuration ci-dessous confie les décisions à un modèle distinct.

Le [Fournisseur AI SDK](https://github.com/OpenRouterTeam/ai-sdk-provider) gère la génération de réponses. Le [Décisions client](https://openrouter.ai/typesafe/jev-1.14) utilise Jev pour le routage et la révision. Configurez les deux sur le serveur.

L'exemple direct utilise `OPENROUTER_API_KEY` et `OPENROUTER_MODEL` sur le serveur et envoie des requêtes payées. Logez `turn.usage` dans la boucle pour inspecter chaque tour.

Pour le préréglage AI SDK, les niveaux par défaut sont `openai/gpt-6-luna`, `openai/gpt-6.1-terra` et `openai/gpt-6.3-astra`. Jev considère la question et les tours récents. Chaque appel retourne sa propre utilisation, y compris les vérifications avant l'exécution et la livraison.

Pour des identifiants personnalisés, des délais ou un paramètre différent, créez la connexion avec vos propres clients.

```js
import { openRouterProvider } from '@agent-inside/core/openrouter';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { OpenRouter } from '@openrouter/sdk';

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY');
const chat = createOpenRouter({ apiKey });
const client = new OpenRouter({ apiKey });
const provider = openRouterProvider(chat, client.alpha.decisions);
```

`openRouterJev` par défaut est `typesafe/jev-1.14`. Il accepte la ressource `alpha.decisions` du client officiel, de sorte que l'application contrôle l'authentification, les chronométrages et les mises à jour SDK. Le paramètre alpha peut changer indépendamment du chat. Jev reçoit le contexte visible par modèle et propose des actions ou des réponses pour examen.

Lorsque OpenRouter rapporte les coûts de tous les échantillons, `usage.cost` les résume. Pour les frais manquants, le catalogue par défaut fournit des estimations pour les modèles admissibles. En option, [taux](../usage.md#usage-and-cost) couvre des lacunes telles que Jev. Définissez `openRouter(key, { pricing: false })` pour sauter les requêtes de catalogue. Vérifiez [turn.finishReason](../api.md#completion-and-recovery) et enregistrez l'utilisation observée même lorsque la génération échoue.

Utiliser [Cloudflare Passerelle AI pour OpenRouter](https://developers.cloudflare.com/ai-gateway/usage/providers/openrouter/)? Définissez le `baseURL` du fournisseur de chat sur le point d'arrivée OpenRouter de la passerelle. Le client de Décisions envoie toujours ses propres demandes séparément.
