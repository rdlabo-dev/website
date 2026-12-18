---
title: "Enregistrer durablement une conversation"
sourceRevision: 4fbb54588f5c10c640572f9d9117be86884c1d7ade5e0943ab21be5e133431f6
---

## SQLite dans un seul isolat Node.js

Copiez [Sculptures.mjs](../../examples/typescript/sqlite-threads.mjs). Créez le magasin une fois et réutilisez-le comme `storage.conversations` sur vos agents. Sa file d'attente vit dans une seule instance. Une seconde instance, un thread de travail ou un processus d'ouverture de la même base de données contourne cette file d'attente.

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteThreadStore } from './sqlite-threads.mjs';

const conversations = sqliteThreadStore(new DatabaseSync('threads.db'));
```

Le [Essai de conformité](../../sdk/typescript/core/test/sqlite-recipe.test.mjs) exerce cette mise en œuvre exacte sur une base de données isolée, y compris la récupération des défaillances et les relevés d'approbation.

## Stockage partagé

Les exemples suivants gèrent la persistance. Fournissez le `withLock` de votre application pour sérialiser tous les écrivains à travers les instances. Utilisez la touche opaque complète pour le stockage et le verrouillage. Gardez la propriété de la charge à travers les appels de modèle et d'outil jusqu'à ce que la sauvegarde finale s'installe. Relâchez toujours en cas d'échec. Ne reessayez jamais le callback, qui peut avoir déjà changé une réservation.

Si vous ne pouvez pas garantir l'accès exclusif, l'itinéraire se tourne vers un propriétaire sérialisé par clé. Un bail qui expire à mi-tour permet à un auteur de s'écraser un snapshot plus récent.

## PostgreSQL

Utilisez un pool pour les déclarations ci-dessous. Évitez de tenir une connexion à partir de ce même pool en attendant que le callback en acquiert un autre. Un pool d'un serait bloqué.

```sql
CREATE TABLE IF NOT EXISTS agent_threads (
  storage_key TEXT PRIMARY KEY,
  snapshot    TEXT NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```ts
import type { Pool } from 'pg';
import type { ThreadStore } from '@agent-inside/core';

export function postgresThreadStore(pool: Pool, withLock: Required<ThreadStore>['withLock']): ThreadStore {
  return {
    async load(key) {
      const { rows } = await pool.query<{ snapshot: string }>(
        'SELECT snapshot FROM agent_threads WHERE storage_key = $1',
        [key],
      );
      return rows[0]?.snapshot;
    },
    async save(key, snapshot) {
      await pool.query(
        `INSERT INTO agent_threads (storage_key, snapshot, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (storage_key)
         DO UPDATE SET snapshot = EXCLUDED.snapshot, updated_at = NOW()`,
        [key, snapshot],
      );
    },
    withLock,
  };
}
```

## Cloudflare D1

Exécutez le tour à l'intérieur du propriétaire responsable de la sérialisation de la clé, par exemple un Objet Durable avec une file d'attente par clé. Une file d'attente isolat-locale dans chaque Worker front-end ne peut pas coordonner les autres.

```sql
CREATE TABLE IF NOT EXISTS agent_threads (
  storage_key TEXT PRIMARY KEY,
  snapshot    TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
```

```ts
import type { ThreadStore } from '@agent-inside/core';

export function d1ThreadStore(db: D1Database, withLock: Required<ThreadStore>['withLock']): ThreadStore {
  return {
    async load(key) {
      const row = await db
        .prepare('SELECT snapshot FROM agent_threads WHERE storage_key = ?1')
        .bind(key)
        .first<{ snapshot: string }>();
      return row?.snapshot;
    },
    async save(key, snapshot) {
      await db
        .prepare(
          `INSERT INTO agent_threads (storage_key, snapshot, updated_at)
           VALUES (?1, ?2, ?3)
           ON CONFLICT(storage_key) DO UPDATE SET snapshot = excluded.snapshot, updated_at = excluded.updated_at`,
        )
        .bind(key, snapshot, Date.now())
        .run();
    },
    withLock,
  };
}
```

## Redis

Utilisez un espace de noms séparé pour les instantanés. Conservez les enregistrements au moins aussi longtemps que des décisions en attente et des reçus de récupération peuvent être nécessaires. Une clé Redis expirant par elle-même ne peut fournir le contrat de verrouillage.

```ts
import type { Redis } from 'ioredis';
import type { ThreadStore } from '@agent-inside/core';

export function redisThreadStore(redis: Redis, withLock: Required<ThreadStore>['withLock']): ThreadStore {
  return {
    async load(key) {
      return (await redis.get('agent:thread:' + key)) ?? undefined;
    },
    async save(key, snapshot) {
      await redis.set('agent:thread:' + key, snapshot);
    },
    withLock,
  };
}
```

Lancez [contrôle de conformité des magasins](conversations.md#persist-a-conversation) sur une base de données jetable. Commencez séparément deux clients indépendants pour la même clé et vérifiez que la seconde charge l'instantané du premier client engagé. Répétez avec le premier client en panne pendant un tour.
