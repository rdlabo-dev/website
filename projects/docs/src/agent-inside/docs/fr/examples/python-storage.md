---
title: "Stocker les fils et messages en SQL (Python)"
sourceRevision: 3e6723f0a093445c1d8c53fe99959cec4f8fa13c0f7c8ec921656198f817706f
---

## Concevoir les tables

Les deux tables suivantes illustrent une conception possible. Vous pouvez aussi associer ces champs à des tables existantes. Ici, les conversations sur les réservations et le stock partagent les deux tables.

Chaque fil utilise comme clé primaire un `thread_id` unique au monde généré par le SDK. Stockez le `user_id` du titulaire uniquement dans la ligne du fil. Chaque message référence son fil par `thread_id`, ce qui permet de commencer chaque conversation à `message_id` 1.

Un utilisateur peut avoir plusieurs réservations. Vérifiez à chaque opération, approbation et récupération comprises, que le fil correspond à la réservation visée. Si les identifiants utilisateur ne sont uniques que par locataire, enregistrez `tenant_id` sur le fil et vérifiez les deux identifiants à chaque lecture ou mise à jour.

| Exemple de table | Données stockées par l’application |
| --- | --- |
| `agent_inside_threads` | Clé primaire `thread_id`. Chaque ligne contient `user_id`, `state`, `version` et un résumé facultatif pour la compression de l’historique. |
| `agent_inside_messages` | Clé primaire `(thread_id, message_id)`. Chaque ligne contient le rôle, le texte et les versions d’entrée et de sortie du message dans la conversation. |

Consultez les exemples pour votre base de données et les [instructions d’installation](../../examples/storage/README.md#your-own-repository).

| Base de données | Exemple d’implémentation du dépôt | Exemple de schéma |
| --- | --- | --- |
| PostgreSQL | [asyncpg](../../examples/storage/postgres_store.py) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [aiomysql](../../examples/storage/mysql_store.py) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [sqlite3](../../examples/storage/sqlite_store.py) | Créé par l’exemple |

Le [code de conversion des messages](../../examples/storage/messages.py) associe le format SQL commun aux champs Python. Il convertit aussi `messageId` en `message_id` dans les résumés enregistrés.

## Enregistrer un fil dans SQLite

L’[adaptateur SQLite](../../examples/storage/sqlite_store.py) associe chaque fil à l’utilisateur authentifié. Configurez `agent` avec [l’outil de disponibilité](../python/agent.md). Exécutez les exemples Python ci-dessous dans la même fonction asynchrone, client du modèle ouvert. Cet exemple enregistre une conversation pour U1.

```python
import sqlite3
from sqlite_store import SQLiteStorage

db = sqlite3.connect(":memory:", autocommit=True)
user_id = "U1"  # Authenticated user ID
storage = SQLiteStorage(db, user_id)
first = await agent.run("Can you seat four tonight?", storage=storage)
```

## Enregistrer le fil et les nouveaux messages

Après la première réponse, le SDK appelle `save` avec la version 0 et deux nouveaux messages. L’adaptateur SQLite valide ces lignes dans une seule transaction.

| Table | Lignes après la première réponse |
| --- | --- |
| `agent_inside_threads` | Une ligne pour cet utilisateur et ce fil, avec le `state` intact du SDK, la version 1 et `compression` défini sur `NULL`. |
| `agent_inside_messages` | Deux lignes avec `added_version = 1` et `removed_version = NULL`. Le message 1 est la question de l’utilisateur, le message 2 la réponse de l’assistant. |

À la version 0, ouvrez une transaction et créez le fil. Si l’identifiant existe déjà, annulez la transaction et signalez un conflit.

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

Ne validez qu’après la réussite de toutes les insertions. Utilisez aussi une transaction par enregistrement lors des appels suivants.

1. Vérifiez l’utilisateur, le fil et la [version fournie](../reference/python-storage.md#load-and-save). Enregistrez le nouvel état et le résumé, puis incrémentez la version. En l’absence de résumé, effacez l’ancien.
2. Pour chaque message précédemment actif absent de `thread["messages"]`, définissez `removed_version` sur la nouvelle version. Conservez le texte d’origine.
3. Insérez seulement les messages de `added` avec `added_version` à la nouvelle version. Validez toutes les modifications ensemble ou annulez la transaction.

Ne mettez à jour un fil SQLite que si sa version correspond toujours à celle lue. Liez le nouvel état, le résumé (ou `NULL`), l’identifiant de l’utilisateur authentifié, celui du fil et la version fournie.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Si aucune ligne ne correspond, annulez la transaction et renvoyez `False`. Sinon, marquez les messages sortis de l’historique actif. Liez la nouvelle version, l’identifiant du fil mis à jour et un tableau JSON des identifiants restants, par exemple `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Ajoutez les nouveaux messages avec le `INSERT` précédent et validez. Validez la mise à jour du fil même si `added` est vide.

Par exemple, résumer les messages 1 et 2 à la version 3 définit `removed_version = 3` sur les deux lignes. Un lecteur ayant déjà obtenu la version 2 peut encore lire les deux messages. Un lecteur ouvrant la version 3 reçoit le résumé et les autres messages originaux.

## Charger les messages actifs et l’état du fil

Créez un autre adaptateur pour la même connexion ouverte à la base. Le SDK lit les lignes enregistrées sans appeler le modèle. Fermer cette base en mémoire détruit ses données.

```python
if first.thread_id:
    reopened = SQLiteStorage(db, user_id)
    saved = await agent.restore(first.thread_id, storage=reopened)
    print(saved.history)
db.close()
```

L’historique contient la question suivie de la réponse. Voici l’implémentation de `load` dans l’exemple SQLite.

Recherchez d’abord le fil par identifiant d’utilisateur authentifié et identifiant de fil demandé. Si aucune ligne ne correspond, renvoyez `None`. Sinon, conservez le résultat dans `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Récupérez ensuite les messages actifs à la version lue. Liez les mêmes identifiants d’utilisateur et de fil puis utilisez la version de `row` pour les deux contrôles de version. Le fil et ses messages restent ainsi cohérents même si une autre requête enregistre une version entre les deux lectures.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

Enfin, combinez `row` et les messages ordonnés de la seconde requête (`rows`) pour reconstituer le fil. Cet exemple montre comment [messages.py](../../examples/storage/messages.py) décode les notes stockées sous forme d’objets JSON sans interpréter le format de compression. Le moteur valide le format fermé v1 au chargement du tour et ignore les notes non prises en charge.

```python
from messages import decode_notes

state, version, notes = row
thread = {
    "state": state,
    "version": version,
    "messages": [
        {"message_id": i, "role": role, "content": content}
        for i, role, content in rows
    ],
}
if notes is not None and (decoded := decode_notes(notes)) is not None:
    thread["compression"] = decoded
```

La consultation ci-dessus se termine à la version 1. Une [modification de réservation](../python/storage.md#save-even-when-there-are-no-new-messages) compte aussi deux messages mais nécessite quatre enregistrements. Le fil atteint donc la version 4 et conserve un reçu. Ne déduisez jamais la version du nombre de messages et ne reconstituez pas un reçu à partir du texte de confirmation.

Après une compression réussie, `load` ne renvoie que les messages originaux postérieurs au dernier message résumé. Les anciens messages pouvant sortir de la conversation sans résumé, l’exemple sélectionne les messages par version enregistrée. Le SDK peut ainsi raccourcir l’historique après un échec de compression ou une nouvelle demande peut remplacer une proposition expirée.

L’application peut interroger séparément les archives complètes. La méthode `agent.restore()` renvoie la conversation conservée et le dernier résultat. Appliquez les contrôles d’accès aux deux tables.

## Lire les archives page par page

Pour l’écran d’historique, interrogez les archives séparément de `load`. Vérifiez l’accès à la réservation à chaque requête. Liez les identifiants de l’utilisateur authentifié et du fil, puis le plus petit identifiant de message de la page. Omettez la condition du curseur à la première page.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Inversez l’ordre de chaque page avant affichage. Les archives incluent les messages sortis du fil actuel. Appliquez les mêmes règles de conservation et de suppression aux deux tables.

[API de stockage](../reference/python-storage.md)
