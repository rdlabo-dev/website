---
title: "Entrées et sorties · TypeScript"
sourceRevision: 1058bf922cc1ee1d42cb32eb896b90efe52658efc4df93af2c3dbdce51a4a35b
---

Passez `files` ou `output` à `agent.run` ou à `thread.run` pour un tour. Ces exemples utilisent un [agent configuré](agent.md).

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Passez un ou plusieurs fichiers dans l’ordre. Chaque entrée peut être un `File`, un `Blob` typé ou `{ mediaType, data: Uint8Array, filename? }`. Ici, `photoBytes` contient une image JPEG et `menuPdf` est un fichier PDF.

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

Avant d’appeler le SDK, contrôlez dans l’application le nombre de fichiers, leur taille et le contenu autorisé. Vérifiez que le modèle et l’évaluateur acceptent tous les formats fournis. Avec des pièces jointes, un avertissement de fonctionnalité non prise en charge par AI SDK arrête le tour, car il peut signaler qu’un fichier manque.

La génération et l’évaluation reçoivent les fichiers à chaque inférence du tour. Le fil conserve le dialogue, qui peut contenir des détails déduits des fichiers. Il ne conserve jamais les pièces jointes elles-mêmes. Fournissez-les à nouveau si nécessaire. Le point de terminaison de chat JSON n’accepte que du texte.

<a id="request-a-typed-reply"></a>

## output

Pour cet exemple, installez Zod avec `npm install zod@^4.5.4`.

Utilisez `output` pour définir la structure de la réponse finale. Le schéma de sortie d’un outil s’applique aux données renvoyées par le service. Pour prendre en charge un large éventail de modèles, rendez tous les champs obligatoires et interdisez les propriétés supplémentaires.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Vous pouvez combiner `files` et `output`. Vérifiez les interruptions avant d’utiliser la réponse. Une réponse invalide donne lieu à une seule nouvelle tentative portant uniquement sur la réponse, dans la limite du budget restant. Elle n’est jamais enregistrée. Une structure valide ne garantit pas l’exactitude des faits. Les reçus proviennent directement du service sans nouvelle génération.
