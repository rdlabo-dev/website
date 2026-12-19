---
title: "Personnaliser la requête et proposer des actions à l’écran"
sourceRevision: 56f2dc8e4d92f361e044f61732885d0bf5dda2b788906ebe10caa22ea3954331
---

## Enregistrer un catalogue une seule fois

Utilisez les mêmes outils pour le [chat et MCP](tools.md#restrict-a-screen-to-the-current-shop). L’[exemple de stock](../../examples/typescript/screen.mjs) accepte un POST JSON avec `{"message":"How many red bottles?"}`. Authentifiez l'appelant et transmettez le service de magasin autorisé sous forme de `context` à chaque appel.

## Requêtes personnalisées

Pour un autre corps, appliquez votre limite de taille et analysez le JSON dans le gestionnaire HTTP. Validez-le une fois avec le schéma d'entrée de votre application. Par exemple, avec Zod, utilisez `const input = await schema.safeParseAsync(body)`. Retournez le code HTTP 400 pour une entrée invalide. Transmettez `input.data.message` à `run` et transmettez le signal de la requête. Déterminez l'accès et les contrôles disponibles à partir de l’état de confiance de l’application.

## Contrôles facultatifs

Installez `zod@^4.5.4` pour utiliser `screenStep`. Indiquez au modèle les contrôles visibles et utilisez la même liste pour valider sa proposition.

```ts
import { createAgent } from '@agent-inside/core';
import { screenStep } from '@agent-inside/core/context/schema';

const agent = createAgent({ model, tools });
const controls = [{ id: 1, kind: 'open', label: 'Reservation' }] as const;
const turn = await agent.run(request, {
  context: session.shop,
  ephemeral: { controls: [...controls] },
  output: screenStep(controls),
});
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

La proposition peut modifier les champs de saisie visibles ou nommer une action. Sans contrôles, seuls des champs vides et une action nulle sont valides. L'application affiche la proposition et vérifie à nouveau l'accès et les valeurs lors de la soumission.

## Réponses structurées dans l’application du restaurant

Utilisez une [sortie typée](structured.md) pour une carte de réservation. Pour réserver, continuez à appliquer les contrôles habituels d’approbation et de validation de l’application.

## Utiliser un transport HTTP personnalisé

Utilisez le [Guide HTTP](http.md) pour les réponses JSON et en streaming. Gérez les tours non terminés avant de sérialiser une carte.

## Fonder la réponse sur l’enregistrement sélectionné

Chargez l'enregistrement sélectionné après avoir vérifié l'accès. Transmettez uniquement les champs que le modèle peut voir dans `ephemeral`. Conservez les services privés dans `context`. Si un outil doit être limité à cet enregistrement, liez le service autorisé à celui-ci dans l'hôte.
