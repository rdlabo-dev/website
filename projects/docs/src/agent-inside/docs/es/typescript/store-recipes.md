---
title: "Guardar una conversación"
sourceRevision: 4fbb54588f5c10c640572f9d9117be86884c1d7ade5e0943ab21be5e133431f6
---

## SQLite en un único entorno aislado de Node.js

Copia [sqlite-threads.mjs](../../examples/typescript/sqlite-threads.mjs). Crea el almacén una sola vez y reutilízalo en los agentes mediante `storage.conversations`. La cola pertenece a una sola instancia. Si otra instancia, un hilo de trabajo u otro proceso abre la misma base de datos, no pasará por esa cola.

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteThreadStore } from './sqlite-threads.mjs';

const conversations = sqliteThreadStore(new DatabaseSync('threads.db'));
```

El [Prueba de conformidad](../../sdk/typescript/core/test/sqlite-recipe.test.mjs) utiliza esta implementación exacta contra una base de datos en memoria aislada. Incluye también mecanismos de recuperación en caso de fallos y intentos de aprobación.

## Almacenamiento compartido

Los siguientes ejemplos muestran cómo se maneja la persistencia de los datos. Es necesario proporcionar el valor de `withLock` de su aplicación para que todos los escritores puedan ser serializados entre las diferentes instancias. Utilice la clave opaca completa tanto para el almacenamiento como para el bloqueo de los datos. Mantenga la propiedad de los datos hasta que se realice el salvado final. Siempre libere los datos en caso de fallo. Nunca vuelva a intentar el llamado a la función de callback,

Si no se puede garantizar el acceso exclusivo, se debe asignar cada ruta a un único propietario para cada clave. Un contrato de arrendamiento que expira a mitad de su duración permite que un escritor obsoleto sobreescriba una instantánea más reciente. También es necesario imponer controles de idempotencia y de versión en el servicio empresarial.

## PostgreSQL

Utilice un “pool” para las instancias de las siguientes declaraciones. Evite mantener una conexión desde el mismo “pool” mientras se espera a que el callback obtenga otra conexión. Un “pool” con una sola instancia puede causar deadlock.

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

Se debe ejecutar el proceso de serialización de la clave por parte del propietario responsable de ello. Por ejemplo, se puede utilizar un Objeto Durable que contenga una cola por clave. Una cola local en cada worker de front-end no puede coordinar a las demás colas.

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

Usa un espacio de nombres independiente para las instantáneas. Conserva los registros mientras puedas necesitar decisiones pendientes y comprobantes de recuperación. Una clave de Redis que caduca no puede garantizar por sí sola el contrato de bloqueo.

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

Ejecute [Verificaciones de cumplimiento de los estándares de almacenamiento](conversations.md#persist-a-conversation) en una base de datos desechable. Inicie, por separado, dos clientes independientes para la misma clave. Verifique que el segundo cliente cargue la instantánea comprometida del primer cliente. Repita el proceso, pero con el primer cliente fallando durante una ronda.
