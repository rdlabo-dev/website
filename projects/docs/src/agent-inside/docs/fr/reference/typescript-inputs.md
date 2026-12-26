---
title: "Référence de l’API des entrées et sorties (TypeScript)"
sourceRevision: 341440307a0d2094814452c55ab4adab8e3c914c1a2fa25d8efae5ec0bc3d2cf
---

## Réponses invalides et approbation en attente

Si l’[état du résultat](typescript-agent.md#result) vaut `completed`, lisez la réponse dans `output`. Pour `pending`, présentez la proposition et attendez la décision de l’utilisateur.

Si la réponse échoue à la validation du schéma, le SDK réessaie une fois avec le budget restant en demandant uniquement une réponse. Il ne stocke jamais de réponse invalide. Une structure valide ne garantit pas l’exactitude des faits. Confirmez une modification de réservation avec le reçu du service.

## Champs des pièces jointes

Passez un tableau de valeurs `File` ou d’objets avec les propriétés suivantes dans `files`. Voir l’[exemple avec photo et carte](../typescript/agent.md#attach-images-and-pdfs).

| Champ | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `mediaType` | string | Oui | — | Type MIME. |
| `data` | Uint8Array | Oui | — | Contenu du fichier. |
| `filename` | string | Non | `File.name` pour les fichiers | Si présent, ne doit pas être vide ni composé uniquement d’espaces. |

## Vérifier les formats de fichiers avant envoi

Limitez le nombre, la taille et le contenu des fichiers avant d’appeler le SDK. Vérifiez que modèle et vérificateur acceptent tous les formats. Si AI SDK signale une fonctionnalité non prise en charge à l’envoi, le tour s’arrête car une pièce jointe peut manquer.

## Ce qui reste dans la conversation

Le SDK envoie les fichiers à chaque appel de génération ou de vérification du tour. Le fil conserve la conversation, qui peut inclure des éléments déduits des fichiers. Renvoyez les fichiers au besoin, car le SDK ne stocke pas les pièces jointes. Le point de terminaison JSON du chat accepte uniquement du texte.
