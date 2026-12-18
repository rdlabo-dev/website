---
title: "Choisir une connexion"
sourceRevision: 38062eed6a5433929917a4f9107f6c50cb9ddbfc501f8a1d635dd6c76a35f305
---

Conservez la [recherche de tables](../README.md#ask-about-a-table) lorsque vous changez de modèle. Choisissez la connexion dont dispose déjà votre serveur.

Commencez par le [adaptateur direct Chat Completions](chat-completions.md) si votre point de départ supporte la sélection forcée de fonctions et `parallel_tool_calls`. Si votre application utilise déjà un modèle AI SDK, conservez-le et utilisez le [Adaptateur AI SDK](#ai-sdk). Les deux chemins acceptent les mêmes outils d'application.

| Mise en œuvre | Modèles de réponse | Classement et examen (Jev) |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| [Chat Completions](chat-completions.md) | Modèle de texte compatible OpenAI | Appel de fonction séparé sur le même ou un autre paramètre |
| [AI SDK](#ai-sdk)                          | Un ou plusieurs modèles d'appel d'outils compatibles | `aiSdkDecisions(model)` ou votre fonction de décision |
| [OpenRouter](openrouter.md)    | OpenRouter fournisseur AI SDK               | `openRouterJev(client.alpha.decisions)`  |
| [Vercel AI Gateway](vercel.md) | Passerelle AI SDK                           | Décisions de passerelle avec `typesafe-ai/jev` |
| [Cloudflare AI](cloudflare.md) | Liaison Workers AI                       | `workersJev(env.AI, env.GATEWAY_ID)`     |
L'entrée racine accepte les fournisseurs directs sans AI SDK ou Zod. Pour un modèle AI SDK, importez `aiSdk` depuis `@agent-inside/core/ai-sdk`. Gardez l'usine racine et les mêmes outils d'application. Aucun client d'exécution Cloudflare ou OpenRouter n'est requis par le noyau.

Un modèle unique peut gérer la classification, la génération et l'examen. Même une réponse courte peut utiliser trois demandes de modèle. Le préréglage AI SDK a besoin d'un modèle qui peut produire des décisions structurées. Un `defineProvider` personnalisé n'a besoin que de capacités `generate` et de modèles. L'adaptateur de décision par défaut demande une fonction unique nommée `decide`. Fournir `decide` explicitement pour utiliser un service de classification et d'examen dédié. L'exécution directe nécessite une fonction appelant même pour les réponses texte. Seuls les outils déclarés comme des lectures sont admissibles à une recherche obligatoire. Si aucun n'est disponible, l'exécution s'arrête avant une autre génération.

## Ce qui reste identique

Utilisez `createAgent({ model, tools })` à la racine pour les connexions directes et `aiSdk(...)`. Enregistrez les outils avec `tool({ kind: ToolKind.Read, ... })`, `ToolKind.Action` ou `ToolKind.Proposal` sur chaque préréglage. Utilisez `thread.run(message)` et lisez `turn.text`, `turn.usage` et `turn.trace` pour tous les fournisseurs. Utilisez [filés de couverture](../conversations.md#continue-a-thread) pour la persistance. Un simple `budget: { limitTokens, usedTokens }` fonctionne à travers les préréglages.

L'API root retourne une chaîne de caractères dans `text` pour `agent.run` et `thread.run`. Les deux transporte retournent directement [Réponses](../conversations.md#actions-and-existing-tools). Utilisez [réponses typées](../structured.md) pour les résultats spécifiques à l'application.

## Importance du transport

|                       | Modèles AI SDK, OpenRouter, Vercel            | Workers directs ayant force obligatoire                                                                                                 |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Outils d'application | Déclarer avec Core `tool`                  | Déclarez l'opération avec `ToolKind`                                                                  |
| Réserves          | `reservedTokens` avec `maxTurnTokens`        | `reservedResponseTokens` avec `maxOutputTokens`                                                                        |
Pour un projet sans AI SDK, utilisez le [Gestionnaire de travail sans SDK](../../../examples/typescript/worker.mjs). Passez [allowedTools](../http.md#per-user-tool-permissions) par run pour restreindre le catalogue. Utilisez un [plan d'écran](../screen.md) pour les propositions d'interface utilisateur et la présentation par écran.

## AI SDK

Commencez par un modèle AI SDK qui prend en charge les appels d'outils et la sortie structurée. Utilisez la même instance pour les trois niveaux et pour le routage et l'examen. Chaque étape fait toujours son propre appel facturable.

```ts
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import type { LanguageModel } from 'ai';
import { z } from 'zod';

export function connect(languageModel: LanguageModel, count: (sku: string) => number) {
  const model = aiSdk(languageModel);
  const tools = {
    stock: tool({
      kind: ToolKind.Read,
      description: 'Check stock by SKU',
      inputSchema: z.object({ sku: z.string() }),
      outputSchema: z.number().int(),
      execute: ({ sku }) => count(sku),
    }),
  };
  return createAgent({ model, tools });
}
```

Passez à une connexion directe en remplaçant la construction du modèle et son importation. Conservez le même catalogue, autorisation et stockage d'approbation. Les dérogations directes `reviewer` et `models` ne s'appliquent qu'aux connexions directes.

Pour les outils hébergés, les niveaux personnalisés ou les préréglages OpenRouter et Vercel, utilisez `createAgent({ model: aiSdk(provider), tools })`. Par exemple, le fournisseur peut fournir `{ models: { routine, reasoning, advanced }, jev: aiSdkDecisions(reviewer) }`. Choisissez des modèles par capacité et vos tarifs réels. Placez le modèle le moins cher approprié en `routine`. OpenRouter lit le catalogue de modèles par défaut. Passez `openRouter(key, { pricing: false })` pour sauter la demande de catalogue. Si le catalogue n'est pas disponible ou prend plus d'une seconde, l'exécution utilise n'importe quel taux manuel et conserve autrement l'ordre configuré.

L'adaptateur AI SDK demande de la confiance sur les décisions de routage. Un score manquant ne peut pas sélectionner le niveau de routine ou forcer une lecture particulière.

Une connexion Jev personnalisée reçoit `{ state, questions }` et un `AbortSignal` optionnel comme deuxième argument et renvoie `{ answers, tokens }` avec modèle optionnel, nombre d'entrées/sorties et coût. Voir les exemples de fournisseurs liés pour les configurations de travail.

### Délais des requêtes Workers

Pour le fournisseur structuré Workers AI, `workersProvider(ai, gatewayId, { deadlineMs: 100_000 })` commence une nouvelle date limite par connexion fournisseur. La classification et la génération partagent l'allocation restante. Le `timeoutMs` par appel bloque toujours chaque génération. Utilisez soit une durée relative soit un `deadline` absolu.

## Connecter votre propre service de modèles

Utilisez `defineProvider` de `@agent-inside/core/provider` pour fournir une fonction de décision et un modèle d'appel d'outils. L'entrée de l'adaptateur n'a pas de dépendance SDK.

```ts
const model = defineProvider({
  models: 'inventory-model',
  capabilities: { 'inventory-model': { tools: true, maxOutputTokens: true } },
  decide,
  generate,
});
const agent = createAgent({ model, tools });
```

`decide(input, signal)` répond aux questions de choix fournies pour le routage et l'examen. `generate(query)` reçoit le modèle sélectionné, les messages dans `input`, les déclarations d'outils, un nom d'outil facultatif requis et le signal d'annulation. Retourner les appels avec des arguments parsés et rapporter l'utilisation des tokens sur les deux chemins. Appliquer `query.maxOutputTokens` chaque fois qu'il est fourni.

Pour le routage à plusieurs niveaux, passez `models: { routine, reasoning, advanced }` et déclarez les capacités pour chaque modèle ID. Le temps d'exécution favorise un niveau vers le niveau capable suivant avant la classification, y compris pour les relevés et les résumés. Le niveau avancé doit soutenir les outils parce que même la réponse finale utilise un outil. Si elle ne peut pas imposer un plafond de sortie explicite, l'exécution est rejetée avant inférence.

## Pièces jointes avec les modèles AI SDK

Déclarez les types de MIME acceptés et la limite d'octets totaux pour chaque modèle admissible. Utilisez le modèle d'ID indiqué par le SDK. Gardez des ID uniques entre les fournisseurs.

```ts
const agent = createAgent({
  model: aiSdk({
    models: { routine: small, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
  }),
});

const result = await agent.run({
  content: [
    { type: 'text', text: 'Describe the label.' },
    { type: 'image', mediaType: 'image/png', data: pngBytes },
  ],
});
```

Utilisez des octets de confiance et validés (`Uint8Array`) pour les pièces d'image, audio et de fichier. L'hôte vérifie que le fichier correspond à son type MIME déclaré. Chaque demande accepte jusqu'à 32 parties et 10 Mio de données binaires. Les limites d'invite du fournisseur s'appliquent toujours. Si aucun modèle n'accepte toutes les pièces jointes, la demande est rejetée avant le chargement de l'historique. Pour les requêtes avec pièces jointes, tout avertissement SDK `unsupported` arrête la génération. L'utilisation compte toujours. L'exécution rejette la réponse et toute opération proposée parce que les fournisseurs choisissent leurs propres étiquettes d'avertissement. Si la difficulté dépasse les niveaux disponibles, la génération s'arrête.

Par défaut, seul le modèle de génération reçoit les octets. Les examinateurs de textes peuvent vérifier la pertinence et la preuve opérationnelle, mais ne peuvent pas vérifier une transcription ou une observation visuelle. L'historique de conversation conserve les détenteurs de place et la réponse, qui peut inclure des informations sensibles. Envoyez à nouveau la pièce jointe pour une nouvelle inspection. Pour la récupération, configurer [stockage des artefacts](../execution.md#durable-attachments).

### Vérifier les images et les fichiers audio

Pour vérifier une transcription, une observation visuelle ou une opération proposée par rapport à l'entrée originale, optez pour un examinateur de confiance distinct. Déclarez ses types MIME acceptés et la limite d'octets total indépendamment de la génération.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk, aiSdkDecisions } from '@agent-inside/core/ai-sdk';

const agent = createAgent({
  model: aiSdk({
    models: { routine: vision, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
    reviewMedia: {
      mediaTypes: ['image/png'],
      maxBytes: 500_000,
      decide: aiSdkDecisions(trustedReviewer),
    },
  }),
});
```

Chaque examen de proposition peut à nouveau envoyer les pièces jointes. Configurez seulement un service autorisé à recevoir à la fois l'entrée originale et la preuve de l'examen. Un callback de décision personnalisé reçoit une nouvelle copie commandée en `input.media`, y compris des parties texte. La classification, le compactage et les tours de texte seulement continuent d'utiliser `jev` sans médias. Un examen peut rejeter une opération. Les autorisations d'approbation et de demande demeurent nécessaires pour un écrit.

Une partie de fichier, un type MIME non pris en charge ou un nombre excessif d'octets rejette la demande avant l'inférence. Un avertissement non pris en charge SDK invalide toujours le verdict et l'utilisation. L'opération ne peut pas procéder à un retour en arrière en texte seulement.

Pour un callback personnalisé, déclarez le fournisseur avec `satisfies ModelProvider` de `@agent-inside/core/ai-sdk` donc TypeScript infère l'entrée de décision et le signal.

## Vérifier la prise en charge des pièces jointes

Après la construction, lancez `node --test sdk/typescript/core/test/media-providers.test.mjs`. Ceci vérifie les requêtes sérialisées de OpenAI Chat and Responses, Gemini, Vertex Express, Anthropic et OpenRouter avec un transport hors ligne. Il couvre JPEG, PNG, les paires ordonnées, l'action et l'examen des réponses, et le refus d'exécuter après un examen non valide. WAV vérifie couverture Chat, Gemini, Vertex et OpenRouter. Un adaptateur acceptant des octets n'établit pas les capacités d'un modèle particulier.

Pour une vérification **payée**, opt-in, préparez deux images bleues synthétiques solides du même élément. Offrez un modèle configuré pour l'entrée d'image, les appels d'outils et la revue structurée. Exécutez chaque cas séparément sous les limites de dépenses de votre fournisseur.

```js
import { readFile } from 'node:fs/promises';
import { checkLabels } from './eval/media.mjs';

const jpg = { mediaType: 'image/jpeg', data: await readFile('blue.jpg') };
const png = { mediaType: 'image/png', data: await readFile('blue.png') };
for (const images of [[jpg], [png], [jpg, png]]) {
  console.log(await checkLabels(model, images));
}
```

La vérification nécessite exactement une recherche pour le bleu et un nombre final de 17. Pour de multiples images, dites s'ils montrent différents produits ou différentes vues d'un produit. Une exécution terminée seule ne peut pas établir une recherche correcte.
