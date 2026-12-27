---
title: "Référence de l’API des entrées et sorties (Python)"
sourceRevision: 093b814748a58fa54d57f58f658a2f51f44c72a6ab383e15faf10540b31d9ea0
---

## Réponses invalides et approbation en attente

Vérifiez les [approbations en attente](python-agent.md#result) avant d’utiliser la réponse. Une réponse invalide donne lieu à un seul nouvel essai limité à la réponse dans le budget restant et n’est jamais enregistrée. Une structure valide ne garantit pas l’exactitude des faits. Les reçus proviennent du service sans nouvelle génération.

## Champs des pièces jointes

Chaque dictionnaire [`Attachment`](../reference/python.md#attachment) accepte ces champs.

| Champ | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `media_type` | string | Oui | — | Type MIME. |
| `data` | bytes | Oui | — | Contenu du fichier. |
| `filename` | string | Non | Aucune | Si présent, ne doit pas être vide ni composé uniquement d’espaces. |

## Vérifier les formats de fichiers avant envoi

Limitez le nombre, la taille et le contenu des fichiers dans l’application avant d’appeler le SDK. Vérifiez que tous les modèles susceptibles de recevoir les fichiers prennent en charge leurs formats, y compris les trois niveaux si vous utilisez le [routage](python-models.md#route-questions-by-difficulty). L’adaptateur Chat Completions intègre les images et les fichiers WAV, MP3 et PDF directement à la requête. L’adaptateur Google y intègre les octets. Les limites du fournisseur s’appliquent aussi.

## Ce qui reste dans la conversation

Le SDK joint les fichiers à chaque requête adressée au modèle qui propose des appels ou rédige la réponse. La classification et la compression de l’historique ne reçoivent aucun fichier. Le fil conserve la conversation, qui peut contenir des détails déduits des fichiers. Renvoyez les fichiers au besoin, car le SDK ne conserve pas les pièces jointes. Le point de terminaison de chat JSON n’accepte que du texte.
