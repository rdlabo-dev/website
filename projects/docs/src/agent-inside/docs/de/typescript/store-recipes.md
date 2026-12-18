---
title: "Ein Gespräch speichern"
sourceRevision: 4fbb54588f5c10c640572f9d9117be86884c1d7ade5e0943ab21be5e133431f6
---

## SQLite in einem einzelnen Node.js-Isolate

Kopieren Sie [sqlite-threads.mjs](../../examples/typescript/sqlite-threads.mjs) Erstellen Sie den Shop einmal und verwenden Sie ihn als `storage.conversations` in Ihren Agenten wieder. Seine Warteschlange lebt in einem Fall. In einer zweiten Instanz, dem Worker-Thread oder dem Prozess, der dieselbe Datenbank öffnet, wird diese Warteschlange umgangen.

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteThreadStore } from './sqlite-threads.mjs';

const conversations = sqliteThreadStore(new DatabaseSync('threads.db'));
```

Das [Konformitätsprüfung](../../sdk/typescript/core/test/sqlite-recipe.test.mjs) übt diese exakte Implementierung gegen eine isolierte In-Memory-Datenbank aus, einschließlich Fehlerwiederherstellung und Genehmigungsprüfungen.

## Gemeinsamer Speicher

Die folgenden Beispiele behandeln Persistenz. Geben Sie das `withLock` Ihrer Anwendung an, um alle Autoren über Instanzen hinweg zu serialisieren. Verwenden Sie den gesamten undurchsichtigen Schlüssel sowohl für die Aufbewahrung als auch für die Verriegelung. Halten Sie das Eigentum von der Last durch Modell- und Tool-Aufrufe bis zum endgültigen Speichern. Immer freigeben bei Misserfolg. Versuchen Sie niemals den Callback, der möglicherweise bereits eine Buchung geändert hat.

Wenn Sie keinen exklusiven Zugriff garantieren können, wendet sich die Route pro Schlüssel an einen serialisierten Besitzer. Ein mietvertrag, der mitte der turn abläuft, lässt einen veralteten schriftsteller einen neueren snapshot überschreiben. Erzwingen Sie auch Idempotenz- und Versionsprüfungen im Geschäftsdienst.

## PostgreSQL

Verwenden Sie einen Pool für die folgenden Anweisungen. Vermeiden Sie es, eine Verbindung aus demselben Pool zu halten, während Sie darauf warten, dass der Callback einen anderen erhält. Ein Pool von einem würde in eine Sackgasse geraten.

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

Führen Sie die Gesprächsrunde innerhalb des Besitzers aus, der für die Serialisierung des Schlüssels verantwortlich ist, z. B. ein Dauerhaftes Objekt mit einer Warteschlange pro Schlüssel. Eine isolierte lokale Warteschlange in jedem Front-End-Worker kann die anderen nicht koordinieren.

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

Verwenden Sie einen separaten Namensraum für Snapshots. Führen Sie Aufzeichnungen mindestens so lange, wie anhängige Entscheidungen und Rückzahlungsbelege erforderlich sind. Ein auslaufender Redis-Schlüssel allein kann den Sperrvertrag nicht bereitstellen.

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

Führen Sie [Konformitätskontrollen im Lager](conversations.md#persist-a-conversation) in einer Einwegdatenbank aus. Starten Sie getrennt zwei unabhängige Clients für denselben Schlüssel und überprüfen Sie, ob der zweite Client den engagierten Snapshot des ersten Clients lädt. Wiederholen Sie mit dem ersten Client, der während einer Gesprächsrunde versagt.
