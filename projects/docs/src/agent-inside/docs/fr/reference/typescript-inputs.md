---
title: "Référence de l’API des entrées et sorties (TypeScript)"
sourceRevision: a4075e47da1d34f0ae16ca5b18a43d1b8a4d9db397e75fd5eaf3bdb9db98ae42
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

Limitez le nombre, la taille et le contenu des fichiers dans l’application avant d’appeler le SDK. Vérifiez que tous les modèles susceptibles de recevoir les fichiers prennent en charge leurs formats, y compris les trois niveaux si vous utilisez le [routage](typescript-models.md#route-questions-by-difficulty). Si AI SDK signale une fonctionnalité non prise en charge à l’envoi des pièces jointes, le tour s’arrête car un fichier pourrait manquer.

## Ce qui reste dans la conversation

Le SDK joint les fichiers à chaque requête adressée au modèle qui propose des appels ou rédige la réponse. La classification et la compression de l’historique ne reçoivent aucun fichier. Le fil conserve la conversation, qui peut contenir des détails déduits des fichiers. Renvoyez les fichiers au besoin, car le SDK ne conserve pas les pièces jointes. Le point de terminaison de chat JSON n’accepte que du texte.
