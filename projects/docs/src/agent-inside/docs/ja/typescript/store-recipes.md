---
title: "会話を永続化する"
sourceRevision: 4fbb54588f5c10c640572f9d9117be86884c1d7ade5e0943ab21be5e133431f6
---

## 単一の Node.js 分離環境で SQLite を使う

[sqlite-threads.mjs](../../examples/typescript/sqlite-threads.mjs) をコピーします。ストアは一度だけ作成し、複数のエージェントで `storage.conversations` として再利用します。そのキューは、1つのインスタンス内に存在します。もう一つの例として、同じデータベースを開くワーカースレッドやプロセスは、そのキューを通過することはありません。

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteThreadStore } from './sqlite-threads.mjs';

const conversations = sqliteThreadStore(new DatabaseSync('threads.db'));
```

[適合性テスト](../../sdk/typescript/core/test/sqlite-recipe.test.mjs)は、この実装を、孤立したメモリ内のデータベースに対して実行しています。また、障害の回復や承認の再試行も含まれています。

## 共有ストレージ

以下の例では、データの永続化がどのように行われるかを示しています。アプリケーションの`withLock`を提供することで、異なるインスタンス間ですべてのライターをシリアル化できます。保存やロックのために、不透明なキー全体を使用してください。最終的な保存が完了するまで、モデルやツールの呼び出しによって所有権が負荷されるのを防ぎます。失敗したときは、必ず諦めるべきです。このコールバックを再実行してはいけません。なぜなら、その際に予約内容が変更されてしまう可能性があるからです。

もし、独占的なアクセスを保証できない場合は、各キーに対して、1つのシリアル化されたオーナーを割り当てることになります。契約期間が途中で終了すると、古いバージョンのデータが新しいデータに上書きされてしまいます。業務サービスでも冪等性を確保し、バージョンを検査します。

## PostgreSQL

以下の文のために、プールを使用してください。コールバックが再び受け取られるまでの間、同じプールから接続を保持しないようにしてください。1つのプールがダウンすると、全体が停止してしまいます。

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

キーをシリアル化する責任を持つオーナーの内部で処理を行います。例えば、キーごとにキューを持つデュラブルオブジェクトのようなものです。各フロントエンドワーカー内にある個別のキューは、他のキューと連携することはできません。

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

スナップショット用には、別の名前空間を使用してください。記録を、少なくとも、決定が下されるまでの期間、または回収されるべき金額が必要となるまでの期間分だけ保持しておく必要があります。有効期限が切れているRedisキーだけでは、ロック契約を実行することはできません。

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

[ストアのコンフォーマンスチェック](conversations.md#persist-a-conversation)を使った一度使い捨てのデータベースで実行してください。同じキーに対して、2つの独立したクライアントを別々に起動し、2番目のクライアントが1番目のクライアントが保持しているスナップショットを読み取ることができるかを確認してください。最初のクライアントが一度失敗した場合でも、同じ手順を繰り返します。
