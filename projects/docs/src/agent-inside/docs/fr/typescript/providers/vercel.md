---
title: "Vercel AI Gateway"
sourceRevision: 86618336cf34c96576cf314048d813e5fe43537a1dd90958d72ac39bafbdc7e6
---

Conservez `tools` de la [recherche de tables](../README.md#ask-about-a-table). Utilisez le point d’entrée AI SDK pour transmettre la conversation via votre passerelle.

Installez le noyau avec `ai@^6.0.191` et `zod@^4.5.4`. Définissez `AI_GATEWAY_API_KEY` sur le serveur. Ce préréglage prend une clé d'API Gateway explicite, y compris sur Vercel. Il effectue des demandes payées. Aucune identification OpenRouter ou Workers n'est nécessaire.

Le fournisseur peut être partagé entre les requêtes. Créez les outils et le thread pour la conversation autorisée.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { vercelGateway } from '@agent-inside/core/vercel';

const key = process.env.AI_GATEWAY_API_KEY;
if (!key) throw new Error('Set AI_GATEWAY_API_KEY');
const provider = vercelGateway(key);

const agent = createAgent({ model: aiSdk(provider), tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens, turn.usage.cost);
```

Pour un serveur, remplacez l’établissement de démonstration par une lecture limitée aux droits de l’utilisateur. [Associez le stockage des threads](../conversations.md#continue-a-thread) au même utilisateur et locataire avant de reprendre sur toutes les requêtes.

Le préréglage envoie la classification et l'examen à `typesafe-ai/jev` par [API des décisions de Vercel](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-decisions). AI SDK 6 gère les appels de génération et d'outil. Les niveaux par défaut sont `openai/gpt-6-luna`, `openai/gpt-6.1-terra` et `openai/gpt-6.3-astra`. Surpasser un niveau avec `aiSdk(provider, { routine: 'openai/gpt-6.1-terra' })`.

Les frais de la passerelle signalé incluent les décisions et les générations. Si aucun frais n'est disponible et qu'aucune [taux](../usage.md#usage-and-cost) correspondante n'a été fournie, le coût de l'ensemble du tour est `null`.
