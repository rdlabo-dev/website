---
title: "Référence de l’API des entrées et sorties (Python)"
sourceRevision: 10a00d12625af7c2bce44774a637bf67da73f7be362b3df9ec2531820b27a21f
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

Limitez le nombre, la taille et le contenu des fichiers dans l’application avant d’appeler le SDK. Vérifiez que modèle et vérificateur acceptent tous les formats. L’adaptateur Chat Completions intègre les images, WAV, MP3 et PDF à la requête. L’adaptateur Google y intègre les octets. Les limites du fournisseur s’appliquent aussi.

## Ce qui reste dans la conversation

Le SDK envoie les fichiers à chaque appel de génération ou de vérification du tour. Le fil conserve la conversation, qui peut inclure des éléments déduits des fichiers. Renvoyez les fichiers au besoin, car le SDK ne stocke pas les pièces jointes. Le point de terminaison JSON du chat accepte uniquement du texte.
