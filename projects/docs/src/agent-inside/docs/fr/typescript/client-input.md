---
title: "Envoyer du texte et des pièces jointes"
sourceRevision: ca295b2e9655d24578d5d9ceebe7f95b88fd77776eeb2576dd7fd018e96cb214
---

Un membre du personnel peut photographier une étiquette de vin et demander à l’assistant de la lire. Envoyez la photo et la question ensemble à [votre point de terminaison](http.md).

Utilisez `createAgentClient` pour une réponse JSON ou un flux de progression. Une chaîne maintient la forme de requête JSON `{ message, ...context }`. Les parties texte deviennent une seule chaîne associée à des nouvelles lignes. Une image, un clip audio ou un fichier commute la requête en multipartie.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/agent' });
const reply = await client.send({
  content: [
    { type: 'text', text: 'Read the label.' },
    { type: 'image', mediaType: 'image/png', data: new Uint8Array(await file.arrayBuffer()) },
  ],
});
```

Utilisez `readAgentRequest` de `@agent-inside/core` pour un point de terminaison personnalisé. Il lit une saisie `Request` une fois et renvoie `{ message, context }`. Passez `message` à `agent.run` après validation des pièces jointes. Traitez `context` comme une entrée d'application non fiable et sélectionnez uniquement les champs attendus. Obtenir l'identité, les permissions et la portée de facturation de la session authentifiée du serveur.

Authentifier et limiter la taille totale de la demande avant l'analyse. Récupère les tampons des corps multiples. Le décodeur vérifie le [Limites de fixation](providers/README.md) et correspond à chaque fichier à son type MIME déclaré. Vérifier les octets réels sur le serveur. Le champ JSON `body` contient les parties ordonnées de `message.content` avec des données binaires omises. Chaque partie binaire a un champ de fichier correspondant `part-N`, où N est son index zéro entre toutes les parties, y compris le texte.

Avec l'historique local, `history.prepare` reçoit le texte avec un support par pièce jointe, tel que `[image attachment]`. Son corps retourné fournit les autres champs de requête. Le client envoie les parties originales dans `message`. Gardez les octets hors du contexte et de l'historique de l'application. Une inspection ultérieure nécessite de nouveau le fichier. Pour les exécutions interrompues voir [pièces jointes durables](execution.md#durable-attachments).
