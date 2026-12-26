---
title: "TypeScript SQLite の使用例"
sourceRevision: "350c76bf4a382e81507d09177d0be0ef11ec9d3ce3603a6353080d04c25bf609"
---

SDK が会話を要約した後も元のメッセージを検索できるようにします。[`sqlite.ts`](../../examples/storage/sqlite.ts) をアプリのディレクトリに置き、インメモリストレージを次のコードで置き換えます。

```ts
import { DatabaseSync } from 'node:sqlite'
import { sqliteStorage } from './sqlite'

const db = new DatabaseSync('chat.sqlite')
const userId = 'U1' // 認証済みユーザーの ID
const storage = sqliteStorage(db, userId)
```

`sqliteStorage()` 関数はテーブルを作成し、[`ThreadStorage`](../reference/typescript-storage.md#threadstorage) を実装したオブジェクトを返します。[2 ターンの会話](../typescript/storage.md)を保存・取得するため、`save()` と `load()` が実行する SQL を見ていきます。

## テーブルを設計する

以下の 2 テーブルは設計の一例です。既存テーブルに同じフィールドを対応付けることもできます。

各スレッドの主キーには SDK が生成したグローバルに一意な `thread_id` を使います。所有者の `user_id` はスレッドの行にだけ保存します。各メッセージは `thread_id` でスレッドを参照するため、会話ごとに `message_id` を 1 から始められます。

1 人のユーザーが複数の予約を持つことがあります。承認や復旧も含め、操作のたびにスレッドが対象の予約に属するかを確認します。ユーザー ID がテナント内でしか一意でない場合、スレッドに `tenant_id` を保存し、読み取りと更新のたびに両方の ID を確認します。

| テーブル例 | アプリが保存するもの |
| --- | --- |
| `agent_inside_threads` | 主キーは `thread_id`。各行に `user_id`、`state`、`version` と、履歴圧縮用の任意の要約を保存します。 |
| `agent_inside_messages` | 主キーは `(thread_id, message_id)`。各行にロール、本文、メッセージが会話に加わったバージョンと外れたバージョンを保存します。 |

ほかのデータベースについては実装例と[セットアップ手順](../../examples/storage/README.md#your-own-repository)を参照してください。

| データベース | リポジトリの実装例 | スキーマ例 |
| --- | --- | --- |
| PostgreSQL | [pg](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [mysql2](../../examples/storage/mysql.ts) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [node:sqlite](../../examples/storage/sqlite.ts) | サンプルで作成 |

## スレッドと新しいメッセージを保存する

最初の保存時のスレッドバージョンは 0 です。`save()` メソッドは `BEGIN IMMEDIATE` でトランザクションを開始し、バージョン 1 のスレッドを作成します。ID がすでに存在すれば何も書き込まずにトランザクションを終了し、`false` を返します。

```sql
INSERT INTO agent_inside_threads (user_id, thread_id, state, version, compression)
VALUES (?, ?, ?, 1, ?)
ON CONFLICT(thread_id) DO NOTHING;
```

同じトランザクション内で `added` のメッセージごとに次の文を 1 回実行します。スレッド ID、メッセージ ID、ロール、元の本文、新しいバージョン（初回保存時は 1）をバインドします。

```sql
INSERT INTO agent_inside_messages
  (thread_id, message_id, role, content, added_version, removed_version)
VALUES (?, ?, ?, ?, ?, NULL);
```

すべての挿入に成功してからコミットします。例外が発生したらロールバックし、呼び出し元に例外を伝えます。

2 回目以降の保存では、トランザクション内で次の文を実行します。新しい状態、要約（または `NULL`）、認証済みユーザーの ID、スレッド ID、読み取ったバージョンをバインドします。

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

一致する行がなければ変更せずに `false` を返します。一致したら、有効な履歴から外れたメッセージに印を付けます。新しいバージョン、更新したスレッドの ID、`[3,4]` などの残ったメッセージ ID の JSON 配列をバインドします。

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

先ほどの `INSERT` で新しいメッセージを追加し、コミットします。`added` が空の場合もスレッドの更新をコミットしてください。

たとえばバージョン 3 でメッセージ 1 と 2 を要約すると、両方の行に `removed_version = 3` が設定されます。すでにバージョン 2 を取得した側は引き続き両方のメッセージを読めます。バージョン 3 を開くと要約と残りの元のメッセージが得られます。

## 有効なメッセージとスレッドの状態を読み込む

`agent.restore()` で会話を取得すると、SQLite アダプターの `load()` メソッドが 2 段階で保存済みの行を読み取ります。

まず、認証済みユーザーの ID と要求されたスレッド ID でスレッドを検索します。一致する行がなければ `undefined` を返します。あれば結果を `row` に保持します。

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

次に読み取ったバージョンで有効なメッセージを取得します。同じユーザー ID とスレッド ID をバインドし、両方のバージョン照合に `row.version` を使います。2 つのクエリの間に別のリクエストが新しいバージョンを保存しても、スレッドとメッセージの整合性を保てます。

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

クエリでは NUL 文字を含むメッセージも Node.js が最後まで読めるよう `json_quote` を使います。引用符付きの本文は `JSON.parse` でデコードします。

最後に `row` と 2 番目のクエリで取得した順序付きメッセージ（`rows`）を組み合わせてスレッドを復元します。この例は上記の列名を使います。[sqlite.ts](../../examples/storage/sqlite.ts) の実装では `messageId` に SQL の別名を使い、無効な要約は除外します。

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

メッセージ数と保存回数は異なる場合があります。スレッドのバージョンには常に `row.version` を使います。

古いメッセージは要約されずにスレッドから外れることがあります。`load()` が返すメッセージは保存したバージョンで判断します。

## アーカイブを 1 ページずつ読み取る

`agent.restore()` メソッドは現在のスレッドに保持されている履歴と最新の結果を返します。圧縮時にスレッドから外れたメッセージを表示するにはメッセージテーブルを直接照会します。

ページを要求するたびに予約へのアクセス権を確認します。最初のページでは `message_id < ?` を省き、認証済みユーザーの ID とスレッド ID をバインドします。次のページでは表示中の最小メッセージ ID を第 3 引数として渡します。

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

引用符付きの本文を `JSON.parse` でデコードします。各ページは逆順にしてから表示します。両テーブルに同じ保持・削除ルールを適用します。
