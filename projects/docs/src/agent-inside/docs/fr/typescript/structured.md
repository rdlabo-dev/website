---
title: "Démarrer une conversation structurée"
sourceRevision: d98246f60d31c6ddcde51dab7358d5f5bcb86180732d363bd2786c8b35011291
---

Utilisez le même agent pour les résultats textuels et typés. Définissez `output` pour l’exécution qui exige une structure particulière. Voir l’[exemple de stock](../../examples/typescript/structured.ts).

```ts
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const agent = createAgent({ model, tools });
const output = z.strictObject({ message: z.string(), options: z.array(z.string()) });
const turn = await agent.run('Which tables are available?', { output });
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

### Langue et choix de réponse

Utilisez la langue de l'utilisateur pour le texte d'affichage. Exprimez les contraintes sur les choix dans le schéma. Utilisez [screenStep](screen.md#optional-controls) pour limiter les propositions aux contrôles actuels.

### Associer lectures et réponses personnalisées

Enregistrez une fois les [outils](tools.md) et fournissez les services autorisés dans `context` à chaque exécution. Vérifiez le [résultat de l’exécution](invocation.md#get-a-typed-result) avant l’affichage. Une fiche valide ne suffit pas à confirmer une réservation.
