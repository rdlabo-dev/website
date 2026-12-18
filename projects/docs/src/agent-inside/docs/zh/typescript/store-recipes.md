---
title: "持久化对话"
sourceRevision: 4fbb54588f5c10c640572f9d9117be86884c1d7ade5e0943ab21be5e133431f6
---

## 在单个 Node.js 隔离环境中使用 SQLite

复制 [sqlite-threads.mjs](../../examples/typescript/sqlite-threads.mjs)。只创建一次存储实例，并通过 `storage.conversations` 在智能体之间复用它。队列仅存在于该实例中。其他实例、工作线程或进程打开同一数据库时会绕过此队列。

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteThreadStore } from './sqlite-threads.mjs';

const conversations = sqliteThreadStore(new DatabaseSync('threads.db'));
```

[一致性测试](../../sdk/typescript/core/test/sqlite-recipe.test.mjs)这个示例展示了如何在一个隔离的内存数据库上执行这种实现方式，其中包括故障恢复以及重试机制的处理。

## 共享存储

以下示例负责持久化。提供应用的 `withLock`，让所有实例的写入操作串行执行。存储和加锁都应使用完整的不透明键。从加载开始，经过模型和工具调用，直到最终保存结束，全程持有锁。失败时务必释放锁。切勿重试回调，因为回调可能已更改预订。

如果你无法确保独占访问权，那么就需要为每个密钥分配一个唯一的拥有者。如果租约在转换过程中到期，那么旧的写入操作就有可能覆盖新的快照。同时，还需要在业务服务中强制执行幂等性和版本检查。

## PostgreSQL

请使用同一个连接池来处理以下语句。在等待回调时，避免从同一个连接池中获取另一个连接。如果只使用一个连接池的话，可能会导致死锁现象。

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

让负责序列化该键的组件来负责这一转换过程，比如，可以使用一个针对每个键的队列来处理这种转换。每个前端工作线程中的本地隔离队列无法与其他队列进行协调。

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

请为快照使用独立的命名空间。记录保存的时间应至少与待处理的决策和恢复凭证所需的时间相当。单独使用即将过期的 Redis 密钥是无法确保锁定的。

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

在一次性数据库上运行 [存储合规性检查](conversations.md#persist-a-conversation)。为同一个键分别启动两个独立的客户端，并验证第二个客户端是否能够加载第一个客户端的已提交数据快照。如果第一个客户端在运行过程中出现故障，则重复上述操作。
