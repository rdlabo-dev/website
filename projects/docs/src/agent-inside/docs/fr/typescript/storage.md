---
title: "Stockage (TypeScript)"
sourceRevision: 58da7731391f0157eaf23248316952ea5f33e2f8418e515c58a23694cbacb5d5
---

Appelez `memoryStorage()` pour créer un stockage de conversations en mémoire.

```ts id=storage-memory
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
```

Agent Inside enregistre dans ce stockage l’historique de la conversation et l’état d’exécution de l’agent. Les messages de l’assistant peuvent aussi contenir dans `tools` les entrées et sorties des consultations récentes. Limitez les résultats aux données que vous pouvez enregistrer et retransmettre au modèle en toute sécurité. Voir [les données conservées](../reference/context.md#conversation-history).

<!-- text=storage-conversation -->
Demandez à l’[agent de disponibilité](README.md#2-use-the-tool-in-chat) « Avez-vous une table pour quatre ce soir ? » puis « Et pour six ? » dans la même conversation, ou fil.

```ts id=storage-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

Grâce à la première question et à sa réponse enregistrées, l’agent comprend que « Et pour six ? » concerne les disponibilités de ce soir.

Chaque échange entre question et réponse constitue un tour. Ces deux tours illustrent le fonctionnement du stockage et le choix du format et du système de stockage pour votre application.

## Récupérer la première réponse en cas de perte

Par défaut, le SDK génère un identifiant de fil. Si vous devez pouvoir récupérer la première réponse, générez un nouvel UUID dans l’application et enregistrez-le avec la requête avant de l’envoyer. Utilisez un stockage limité au périmètre de l’appelant et persistant après redémarrage.

```ts id=storage-first-request
const newThreadId = crypto.randomUUID()
// Enregistrez newThreadId dans la session de l’utilisateur avant d’appeler l’agent.
const first = await agent.run('Can you seat four tonight?', { storage, newThreadId })
```

Utilisez `newThreadId` uniquement pour la première question avec `run` ou `stream`. Pour poursuivre un chat existant, utilisez `threadId`. Si la réponse se perd, [restaurez la conversation](agent.md#retrieve-a-conversation) avec l’UUID enregistré et le même périmètre de stockage. Vérifiez la requête enregistrée et son résultat avant de réessayer.

Une nouvelle tentative de création avec un UUID déjà enregistré déclenche `thread_conflict`. Deux requêtes concurrentes peuvent toutes deux appeler le modèle ou des outils de lecture, mais une seule peut créer le fil. L’absence d’enregistrement peut indiquer que la première requête est encore en cours. Vérifiez l’opération initiale avant d’envoyer une autre modification.

## Fonctionnement du stockage

L’objet `storage` passé à `agent.run()` implémente [`ThreadStorage`](../reference/typescript-storage.md#threadstorage).

Vous pouvez changer de format et de système de stockage sans modifier l’appel à `agent.run()` tant que le nouveau stockage implémente les deux mêmes méthodes.

| Méthode asynchrone | Rôle | Valeur de retour |
| --- | --- | --- |
| `load(id)` | Lit l’historique et l’état d’exécution pour un identifiant de fil | Un `Thread`, ou `undefined` si le fil n’existe pas |
| `save(id, thread, added)` | Enregistre ensemble l’état du fil et les nouveaux messages | `true` en cas de succès, `false` en cas de conflit d’écriture |

Le SDK appelle les deux méthodes pour vous. Il enregistre la première question et sa réponse avec `save()`. Pour « Et pour six ? », il appelle `load()` pour relire le fil puis `save()` pour le mettre à jour après sa réponse.

Chaque enregistrement réussi incrémente la version du fil de un. Elle vaut 1 après la première réponse et 2 après la seconde.

Passer un identifiant utilisateur dans `context` ne limite pas l’accès aux fils. L’application doit vérifier les droits et limiter les fils accessibles en lecture et écriture.

## Choisir un format de stockage

Quand la conversation s’allonge, le SDK peut [résumer les anciens échanges pour compresser l’historique envoyé au modèle](../reference/context.md#long-conversations). L’interface peut toutefois devoir afficher la question initiale « Avez-vous une table pour quatre ce soir ? »

Choisissez le format selon que vous avez besoin ou non des messages d’origine après compression.

| Format | Unité de stockage | Après compression |
| --- | --- | --- |
| [Instantané](#save-thread-snapshots) | Un enregistrement par fil | Écraser l’instantané supprime le texte initial des messages résumés |
| [Enregistrements normalisés](#normalize-threads-and-messages) | Enregistrements distincts pour l’état du fil et chaque message | L’ajout des messages préserve le texte original pour la recherche |

Dans les deux cas, `load()` renvoie un `Thread`. Dans SQLite, par exemple, enregistrez l’instantané dans une seule ligne ou normalisez les données sur plusieurs tables.

### Enregistrer des instantanés de fils

Pour poursuivre une conversation, enregistrez ensemble l’état d’exécution et les messages tels qu’ils apparaissent dans l’argument `thread` de `save()`. Cet instantané contient tout le fil à cet instant, nouveaux messages compris. Inutile d’enregistrer `added` séparément.

Choisissez un stockage d’instantanés adapté à votre environnement.

| Fonction | Système de stockage | Usage courant |
| --- | --- | --- |
| [`memoryStorage()`](#store-conversations-in-memory) | Mémoire | Développement local et tests |
| [`redisStorage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | Partager les conversations entre serveurs |
| [`durableStorage()`](#store-conversations-in-cloudflare-durable-objects) | Cloudflare Durable Objects | Exécuter un agent dans un Durable Object <!-- feature=storage-durable-objects --> |
| [`webStorage()`](#store-conversations-in-the-browser-with-indexeddb) | IndexedDB | Démos dans le navigateur uniquement <!-- feature=storage-indexeddb --> |

#### Stocker les conversations en mémoire

Chaque appel à `memoryStorage()` crée un nouveau stockage. Pour poursuivre la conversation, réutilisez la même instance pour les questions suivantes.

Les conversations en mémoire disparaissent à l’arrêt du processus. Si différents processus peuvent traiter les requêtes successives, comme dans une application serverless, utilisez un stockage partagé tel que Redis.

#### Stocker les conversations dans Redis ou Valkey

<!-- text=storage-redis -->
Utilisez [`redisStorage()`](../../examples/storage/README.md#redis-and-valkey) pour Redis et Valkey. Passez un client connecté comme `client` et incluez l’identifiant de l’utilisateur authentifié dans `prefix`.

```diff id=storage-redis
- import { memoryStorage } from '@agent-inside/core'
+ import { redisStorage } from '@agent-inside/core/redis'

- const storage = memoryStorage()
+ const userId = 'U1' // Authenticated user ID
+ const storage = redisStorage(client, { prefix: `user:${userId}` })
```

Pour U1, la clé est `user:U1:<thread ID>`. Si le serveur A traite la demande pour quatre, le serveur B peut répondre à « Et pour six ? » avec le même préfixe et le même identifiant de fil.

Changer de stockage ne transfère pas les conversations en mémoire. Si elles doivent survivre à un redémarrage, vérifiez la configuration de persistance de Redis ou Valkey.

#### Stocker les conversations dans Cloudflare Durable Objects

<!-- feature=storage-durable-objects -->

Si l’agent s’exécute dans un Durable Object, passez le stockage de l’objet à [`durableStorage()`](../../examples/storage/README.md#cloudflare-durable-objects). Le premier argument du constructeur du Durable Object est `ctx`.

```diff id=storage-durable-objects
- import { memoryStorage } from '@agent-inside/core'
+ import { durableStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = durableStorage(ctx.storage)
```

Si vous attribuez un Durable Object par utilisateur, envoyez « Avez-vous une table pour quatre ce soir ? » et « Et pour six ? » au même objet de cet utilisateur.

`durableStorage()` vérifie et actualise la version du fil en une seule transaction. Cloudflare Workers KV n’offre pas les garanties de cohérence nécessaires.

#### Stocker les conversations dans le navigateur avec IndexedDB

<!-- feature=storage-indexeddb -->

Utilisez [`webStorage()`](../../examples/storage/README.md#browser-demos) pour conserver les conversations après rechargement de la page dans une démo web.

```diff id=storage-indexeddb
- import { memoryStorage } from '@agent-inside/core'
+ import { webStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = webStorage({ prefix: 'restaurant-demo' })
```

Pour poursuivre la conversation dans un autre onglet, ouvrez une page de même origine dans le même navigateur et utilisez le même préfixe et le même identifiant de fil.

Les utilisateurs peuvent modifier les données du navigateur. Pour les démos, utilisez des réservations fictives et simulez les modifications.

### Normaliser les fils et les messages

Une application qui liste les conversations par utilisateur n’a pas besoin des mêmes informations par fil que celle qui les regroupe par réservation.

Les besoins de l’application et le modèle de données existant déterminent les tables et colonnes. Le SDK vous laisse choisir le schéma. Implémentez `ThreadStorage` avec vos propres tables.

Voici les données enregistrées par l’[exemple SQLite](#sqlite-example) après les deux tours ci-dessus. Pour plus de lisibilité, nous avons abrégé l’identifiant du fil en `T1` et omis quelques colonnes.

La table `agent_inside_threads` contient une ligne pour U1. Le SDK n’ayant pas encore compressé l’historique, `compression` vaut `NULL`.

| thread_id | user_id | version | compression |
| --- | --- | ---: | --- |
| T1 | U1 | 2 | `NULL` |

La table `agent_inside_messages` contient quatre lignes avec le même identifiant de fil. La colonne `added_version` indique la version du fil où chaque message est apparu.

| thread_id | message_id | role | content | added_version |
| --- | ---: | --- | --- | ---: |
| T1 | 1 | user | Avez-vous une table pour quatre ce soir ? | 1 |
| T1 | 2 | assistant | Nous avons des tables à 19 h et à 20 h. | 1 |
| T1 | 3 | user | Et pour six ? | 2 |
| T1 | 4 | assistant | Nous pouvons accueillir six personnes à 20 h. | 2 |

#### Implémenter `ThreadStorage`

Suivons les lectures et écritures pour « Et pour six ? ».

`load()` lit l’état d’exécution du fil T1 et les messages actifs à la version 1. À ce stade, le [`Thread`](../reference/typescript-storage.md#thread-fields) ne contient que les messages 1 et 2, la question initiale et sa réponse.

Dès que l’agent a une réponse, le SDK appelle `save()` avec ces arguments.

<!-- text=storage-save -->
| Argument | Valeur |
| --- | --- |
| `id` | Identifiant du fil `T1` |
| `thread` | État actualisé et quatre messages. Le champ `version` contient encore la version précédente, 1 |
| `added` | Messages 3 et 4, « Et pour six ? » et sa réponse |

Insérer les quatre messages de `thread.messages` dupliquerait les deux premiers identifiants. Passez le fil à la version 2 et insérez seulement les deux messages de `added` pour obtenir les lignes ci-dessus.

Quand la compression retire un message de `thread.messages`, consignez la version dans `removed_version`. Ainsi, `load()` peut l’exclure et l’application peut toujours rechercher son texte original.

#### Éviter les mises à jour concurrentes incompatibles

Supposons que deux requêtes lisent la version 1 du même fil. La première à enregistrer passe à la version 2. L’autre tente toujours d’enregistrer une modification fondée sur la version 1.

Pour éviter une écriture obsolète, `save()` doit vérifier et mettre à jour la version puis insérer les nouveaux messages dans une même transaction.

- Ne créez un fil que si la version reçue est 0 et le fil n’existe pas encore.
- Ne mettez à jour un fil existant que si la version stockée correspond à celle reçue.
- En cas de succès, incrémentez la version, validez et renvoyez `true`. En cas de conflit, renvoyez `false` sans rien écrire.

Ici, pour la seconde requête, `agent.run()` lève une exception `AgentError` dont `reason` vaut `thread_conflict`. [Vérifiez le dernier état](agent.md#handle-a-stopped-turn) avant de décider de la suite. Si le stockage lui-même échoue, propagez l’exception de `save()`.

#### Enregistrer même sans nouveaux messages

L’utilisateur ouvre une conversation par « Modifiez ma réservation pour quatre personnes ». Le prix passe de 200 à 220 $ avant la première approbation et l’utilisateur approuve la proposition révisée. Le SDK appelle `save()` quatre fois.

| Moment de l’enregistrement par le SDK | Version avant | Identifiants dans `thread.messages` | Identifiants dans `added` | Version après |
| --- | ---: | --- | --- | ---: |
| Présenter la proposition à 200 $ | 0 | [1] | [1] | 1 |
| Présenter la proposition révisée à 220 $ | 1 | [1] | [] | 2 |
| Après approbation, sélectionner une seule requête pour modifier la réservation | 2 | [1] | [] | 3 |
| Enregistrer le résultat de la modification | 3 | [1, 2] | [2] | 4 |

Les deuxième et troisième enregistrements actualisent l’état et la version du fil même si `added` est vide. Omettre l’un ou l’autre ferait perdre soit le prix révisé, soit la trace de la requête autorisée à modifier la réservation.

#### Exemple SQLite

Les exemples [MySQL](../../examples/storage/mysql.ts) et [PostgreSQL](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) implémentent `load()` et `save()` avec les tables de l’application. Voici comment passer à un stockage normalisé avec SQLite.

<!-- text=storage-sqlite -->
Placez [`sqlite.ts`](../../examples/storage/sqlite.ts) à côté du code applicatif et importez-le comme suit.

```diff id=storage-sqlite
- import { memoryStorage } from '@agent-inside/core'
+ import { DatabaseSync } from 'node:sqlite'
+ import { sqliteStorage } from './sqlite'

- const storage = memoryStorage()
+ const db = new DatabaseSync('chat.sqlite')
+ const userId = 'U1' // Authenticated user ID
+ const storage = sqliteStorage(db, userId)
```

<!-- text=storage-sqlite-owner -->
Le stockage renvoyé par `sqliteStorage()` lit et écrit seulement les lignes correspondant à la fois à l’identifiant utilisateur et à celui du fil.

Exécutez le premier exemple puis appelez `db.close()`. Rouvrez le même fichier, créez un stockage pour le même identifiant utilisateur et passez l’identifiant du fil initial à `load()`. Vous retrouverez les quatre messages.

[Voir comment l’exemple SQLite stocke les fils et les messages](../examples/typescript-storage.md)

## Résumé

Pour poursuivre une conversation, utilisez un stockage d’instantanés intégré. Normalisez fils et messages pour rechercher le texte original après compression.

Le stockage préserve aussi l’état d’exécution de l’agent. Lorsque vous [demandez l’approbation d’une modification de réservation](approval.md), l’utilisateur peut fermer l’application et revenir examiner la proposition enregistrée.
