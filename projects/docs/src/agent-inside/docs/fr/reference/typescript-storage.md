---
title: "Référence de l’API de stockage (TypeScript)"
sourceRevision: 8441193669ab78f8d447928b12d89c27b895ab813d4d218f9496bc2e2fcb9aef
---

## Valeur renvoyée par `restore`

Passez l’identifiant du fil enregistré en premier argument de `agent.restore()`. Dans le deuxième, fournissez un stockage limité au périmètre de la conversation d’origine. Si les outils ont besoin d’informations sur l’utilisateur, incluez `context` avec les droits actuels. Conservez la version du contrat et les noms des outils autorisés. Une conversation sans proposition enregistrée, écriture réservée ni reçu peut [reprendre avec des lectures supplémentaires](../migration.md#add-reads-to-a-saved-chat). Démarrez une nouvelle conversation pour toute nouvelle action.

La méthode `agent.restore()` lit le fil enregistré sans appeler de modèle ni d’outil.

- `history` contient les messages conservés dans l’ordre. Chacun a un champ `role` (`user` ou `assistant`) et un texte `content`.
- `status` et les autres [champs du résultat](typescript-agent.md#result) décrivent le dernier tour enregistré. Une proposition en attente reste distincte des messages. La question du client reste le dernier message jusqu’au règlement de la proposition.
- Si la proposition a expiré, `status` vaut `null`. Vous pouvez toujours afficher les messages conservés.
- Une réponse complète reste disponible dans `output` même si la question et la réponse dépassent la limite de 16 Kio de l’historique. Dans ce cas, `history` est vide.

## ThreadStorage

Les [adaptateurs de stockage intégrés](typescript-storage-adapters.md) enregistrent un instantané du fil entier. Les implémentations personnalisées suivent le même contrat de lecture et d’écriture.

Les [types du SDK](../../sdk/typescript/core/src/types.ts) définissent deux méthodes asynchrones. Liez chaque instance de stockage au [périmètre autorisé](../typescript/storage.md#how-storage-works) de la requête. Le SDK passe l’identifiant brut du fil aux deux méthodes.

### `load` et `save`

```ts
import type { ThreadStorage, Thread, Message } from '@agent-inside/core'
```

| Méthode | Valeur de retour |
| --- | --- |
| `load(id: string)` | `Promise<Thread \| undefined>` |
| `save(id: string, thread: Thread, added: Message[])` | `Promise<boolean>` |

- `load` renvoie un [fil](#thread-fields) enregistré ou `undefined` si le fil n’existe pas.
- `save` vérifie la version et écrit le fil de façon atomique. À la version zéro, ne créez le fil que s’il n’existe pas. Sinon, exigez que la version stockée corresponde. Enregistrez `version + 1` et renvoyez `true` après validation de la transaction.
- En cas de conflit de versions, n’écrivez rien et renvoyez `false`. Levez une exception en cas de défaillance du stockage.

## Champs du fil

| Champ | Données à enregistrer |
| --- | --- |
| `state` | État d’exécution opaque. Conservez la chaîne à l’identique. |
| `messages` | Conservez les messages actuels à l’identique et dans l’ordre. Chaque message comporte un `messageId` numérique, un champ `role` valant `user` ou `assistant` et un texte `content`. Les identifiants augmentent dans le fil et peuvent être discontinus. |
| `compression` | Objet de notes facultatif. Le format v1 pris en charge contient le dernier `messageId` de l’assistant couvert, `version` à 1, un champ `summary` et une liste de `goals`. Chaque objectif a une chaîne `goal` et une liste de `constraints`. Les notes sans version des anciens SDK ont les mêmes champs sauf `version`. Renvoyez l’objet JSON stocké sans interpréter sa version. Omettez toute valeur qui n’est pas un objet JSON valide. En l’absence de notes, effacez les précédentes. |
| `version` | Nombre d’enregistrements validés. Lors d’une sauvegarde, il s’agit de la version attendue avant écriture, initialement zéro. |

Les messages de l’assistant peuvent inclure un tableau facultatif `tools`. Chaque consultation contient `name`, un objet JSON `input`, une sortie JSON validée `output` et, s’il est configuré, `toolId`. Remplacez l’instantané à chaque enregistrement pour supprimer les entrées expirées. L’archive `added` et l’historique restauré du chat ne contiennent que du texte. Les stockages qui reconstituent les messages à partir de cette archive, comme dans l’exemple SQL normalisé, perdent le [contexte des consultations](context.md#conversation-history). Pour ne conserver que le texte, omettez `tools` à l’enregistrement des messages.

Si vous normalisez `Compression` sur plusieurs tables, stockez ensemble l’identifiant du message couvert, la version du format et le résumé. Préservez l’ordre des lignes `CompressionGoal` et des contraintes de chaque objectif. Au chargement, reconstituez les listes dans cet ordre, y compris les listes vides. Remplacez les notes et les lignes enfants dans la même transaction que le fil. Si `compression` est absent à l’enregistrement, supprimez les notes précédentes et leurs lignes enfants.

Le moteur d’exécution lit les notes sans version au format v1. L’ajout de champs exige une nouvelle version du format. Si les notes sont mal formées, contiennent des champs inconnus ou utilisent une version non prise en charge, le moteur les ignore et les supprime à la prochaine sauvegarde. Les messages conservés, approbations en attente, réservations d’écriture incertaines et reçus restent récupérables. Un worker utilisant un ancien SDK peut supprimer les notes d’un worker plus récent. Coordonnez donc les mises à niveau lors d’un changement de format.

Le champ `version` du fil compte les sauvegardes indépendamment de `version` de l’agent, qui identifie le contrat des outils.

[Enregistrer un fil et ses messages en SQL](../examples/typescript-storage.md)
