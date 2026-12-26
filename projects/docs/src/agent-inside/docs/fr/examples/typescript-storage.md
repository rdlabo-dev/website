---
title: "Stocker les conversations dans SQLite (TypeScript)"
sourceRevision: 350c76bf4a382e81507d09177d0be0ef11ec9d3ce3603a6353080d04c25bf609
---

Gardez les messages originaux consultables même après la création d’un résumé par le SDK. Placez [`sqlite.ts`](../../examples/storage/sqlite.ts) dans le répertoire de votre application et remplacez le stockage en mémoire par ce code.

```ts
import { DatabaseSync } from 'node:sqlite'
import { sqliteStorage } from './sqlite'

const db = new DatabaseSync('chat.sqlite')
const userId = 'U1' // Identifiant de l’utilisateur authentifié
const storage = sqliteStorage(db, userId)
```

La fonction `sqliteStorage()` crée les tables et renvoie un objet implémentant [`ThreadStorage`](../reference/typescript-storage.md#threadstorage). Examinons les requêtes SQL de `save()` et `load()` pour stocker et retrouver une [conversation de deux tours](../typescript/storage.md).

## Concevoir les tables

Les deux tables suivantes illustrent une conception possible. Vous pouvez aussi associer ces champs à des tables existantes.

Chaque fil utilise comme clé primaire un `thread_id` unique au monde généré par le SDK. Stockez le `user_id` du titulaire uniquement dans la ligne du fil. Chaque message référence son fil par `thread_id`, ce qui permet de commencer chaque conversation à `message_id` 1.

Un utilisateur peut avoir plusieurs réservations. Vérifiez à chaque opération, approbation et récupération comprises, que le fil correspond à la réservation visée. Si les identifiants utilisateur ne sont uniques que par locataire, enregistrez `tenant_id` sur le fil et vérifiez les deux identifiants à chaque lecture ou mise à jour.

| Exemple de table | Données stockées par l’application |
| --- | --- |
| `agent_inside_threads` | Clé primaire `thread_id`. Chaque ligne contient `user_id`, `state`, `version` et un résumé facultatif pour la compression de l’historique. |
| `agent_inside_messages` | Clé primaire `(thread_id, message_id)`. Chaque ligne contient le rôle, le texte et les versions d’entrée et de sortie du message dans la conversation. |

Pour d’autres bases, consultez les exemples d’implémentation et les [instructions d’installation](../../examples/storage/README.md#your-own-repository).

| Base de données | Exemple d’implémentation du dépôt | Exemple de schéma |
| --- | --- | --- |
| PostgreSQL | [pg](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [mysql2](../../examples/storage/mysql.ts) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [node:sqlite](../../examples/storage/sqlite.ts) | Créé par l’exemple |

## Enregistrer le fil et les nouveaux messages

Au premier enregistrement, le fil est à la version 0. La méthode `save()` ouvre une transaction avec `BEGIN IMMEDIATE` et crée le fil à la version 1. Si l’identifiant existe déjà, elle termine la transaction sans écrire et renvoie `false`.

```sql
INSERT INTO agent_inside_threads (user_id, thread_id, state, version, compression)
VALUES (?, ?, ?, 1, ?)
ON CONFLICT(thread_id) DO NOTHING;
```

Dans la même transaction, exécutez cette instruction pour chaque message de `added`. Liez les identifiants du fil et du message, le rôle, le texte d’origine et la nouvelle version (1 au premier enregistrement).

```sql
INSERT INTO agent_inside_messages
  (thread_id, message_id, role, content, added_version, removed_version)
VALUES (?, ?, ?, ?, ?, NULL);
```

Validez seulement si toutes les insertions réussissent. En cas d’exception, annulez la transaction et propagez l’exception à l’appelant.

Aux enregistrements suivants, exécutez cette instruction dans la transaction. Liez le nouvel état, le résumé (ou `NULL`), les identifiants de l’utilisateur authentifié et du fil, puis la version lue.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Si aucune ligne ne correspond, renvoyez `false` sans rien modifier. Sinon, marquez les messages sortis de l’historique actif. Liez la nouvelle version, l’identifiant du fil mis à jour et un tableau JSON des identifiants des messages restants, par exemple `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Ajoutez les nouveaux messages avec le `INSERT` précédent et validez. Validez la mise à jour du fil même si `added` est vide.

Par exemple, résumer les messages 1 et 2 à la version 3 définit `removed_version = 3` sur les deux lignes. Un lecteur ayant déjà obtenu la version 2 peut encore lire les deux messages. Un lecteur ouvrant la version 3 reçoit le résumé et les autres messages originaux.

## Charger les messages actifs et l’état du fil

Quand `agent.restore()` récupère la conversation, la méthode `load()` de l’adaptateur SQLite lit les lignes enregistrées en deux étapes.

Recherchez d’abord le fil par identifiant d’utilisateur authentifié et identifiant de fil demandé. Si aucune ligne ne correspond, renvoyez `undefined`. Sinon, conservez le résultat dans `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Récupérez ensuite les messages actifs à la version lue. Liez les mêmes identifiants d’utilisateur et de fil puis utilisez `row.version` pour les deux contrôles de version. Le fil et ses messages restent ainsi cohérents même si une autre requête enregistre une version entre les deux lectures.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

La requête utilise `json_quote` pour permettre à Node.js de lire le message complet même en présence d’un caractère NUL. Décodez le texte entre guillemets avec `JSON.parse`.

Enfin, combinez `row` et les messages ordonnés de la seconde requête (`rows`) pour reconstruire le fil. Cet exemple utilise les noms de colonnes ci-dessus. [sqlite.ts](../../examples/storage/sqlite.ts) utilise un alias SQL pour `messageId` et ignore les résumés invalides.

```ts
const thread = {
  state: row.state,
  version: row.version,
  messages: rows.map(m => ({
    messageId: Number(m.message_id),
    role: m.role,
    content: JSON.parse(m.content),
  })),
  ...(row.compression == null ? {} : { compression: JSON.parse(row.compression) }),
}
```

Le nombre de messages peut différer du nombre d’enregistrements. Utilisez toujours `row.version` pour la version du fil.

Les anciens messages peuvent quitter le fil sans résumé. Utilisez la version enregistrée pour déterminer les messages renvoyés par `load()`.

## Lire les archives page par page

La méthode `agent.restore()` renvoie l’historique conservé dans le fil actuel et le dernier résultat. Pour afficher les messages sortis du fil lors de la compression, interrogez directement la table des messages.

Vérifiez l’accès à la réservation à chaque page. Pour la première, omettez `message_id < ?` et liez les identifiants de l’utilisateur authentifié et du fil. Pour la suivante, passez le plus petit identifiant de message affiché comme troisième argument.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Décodez le texte entre guillemets avec `JSON.parse`. Inversez chaque page avant affichage. Appliquez les mêmes règles de conservation et de suppression aux deux tables.
