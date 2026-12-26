---
title: "Python SQLite の使用例"
sourceRevision: "3e6723f0a093445c1d8c53fe99959cec4f8fa13c0f7c8ec921656198f817706f"
---

## テーブルを設計する

以下の 2 テーブルは設計の一例です。既存のテーブルに同じフィールドを対応付けても構いません。この例では予約と在庫の会話で両方のテーブルを共有します。

各スレッドの主キーには SDK が生成したグローバルに一意な `thread_id` を使います。所有者の `user_id` はスレッドの行にだけ保存します。各メッセージは `thread_id` でスレッドを参照するため、会話ごとに `message_id` を 1 から始められます。

1 人のユーザーが複数の予約を持つことがあります。承認や復旧も含め、操作のたびにスレッドが対象の予約に属するかを確認します。ユーザー ID がテナント内でしか一意でない場合、スレッドに `tenant_id` を保存し、読み取りと更新のたびに両方の ID を確認します。

| テーブル例 | アプリが保存するもの |
| --- | --- |
| `agent_inside_threads` | 主キーは `thread_id`。各行に `user_id`、`state`、`version` と、履歴圧縮用の任意の要約を保存します。 |
| `agent_inside_messages` | 主キーは `(thread_id, message_id)`。各行にロール、本文、メッセージが会話に加わったバージョンと外れたバージョンを保存します。 |

利用するデータベースの例と[セットアップ手順](../../examples/storage/README.md#your-own-repository)を参照してください。

| データベース | リポジトリの実装例 | スキーマ例 |
| --- | --- | --- |
| PostgreSQL | [asyncpg](../../examples/storage/postgres_store.py) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [aiomysql](../../examples/storage/mysql_store.py) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [sqlite3](../../examples/storage/sqlite_store.py) | サンプルで作成 |

[メッセージ変換コード](../../examples/storage/messages.py)で共通の SQL 形式を Python のフィールドに対応付けます。保存済みの要約にある `messageId` も `message_id` に変換します。

## SQLite にスレッドを保存する

[SQLite アダプター](../../examples/storage/sqlite_store.py)は各スレッドを認証済みのユーザーに紐付けます。`agent` に[空席照会ツール](../python/agent.md)を設定します。以下の Python の例は、モデルクライアントを開いたまま同じ非同期関数内で実行します。ここではユーザー U1 の会話を保存します。

```python
import sqlite3
from sqlite_store import SQLiteStorage

db = sqlite3.connect(":memory:", autocommit=True)
user_id = "U1"  # Authenticated user ID
storage = SQLiteStorage(db, user_id)
first = await agent.run("Can you seat four tonight?", storage=storage)
```

## スレッドと新しいメッセージを保存する

最初の回答の後、SDK は `save` にバージョン 0 と新しいメッセージ 2 件を渡します。SQLite アダプターはこれらの行を 1 つのトランザクションでコミットします。

| テーブル | 最初の回答後の行 |
| --- | --- |
| `agent_inside_threads` | ユーザーとスレッドに対応する 1 行。SDK の `state` はそのまま、バージョンは 1、`compression` は `NULL` です。 |
| `agent_inside_messages` | `added_version = 1`、`removed_version = NULL` の 2 行。メッセージ 1 はユーザーの質問、メッセージ 2 はアシスタントの回答です。 |

バージョン 0 ではトランザクションを開始し、スレッドを作成します。ID がすでに存在する場合はロールバックして競合を報告します。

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

すべての挿入に成功してからコミットします。以降の呼び出しでも保存ごとに 1 つのトランザクションを使います。

1. ユーザー、スレッド、[渡されたバージョン](../reference/python-storage.md#load-and-save)を照合します。新しい状態と要約を保存し、バージョンを 1 増やします。要約がなければ古い要約を消去します。
2. 以前は有効で現在の `thread["messages"]` にはないメッセージごとに、`removed_version` を新しいバージョンに設定します。元の本文は保持します。
3. `added` のメッセージだけを挿入し、`added_version` を新しいバージョンに設定します。変更をまとめてコミットするか、トランザクションをロールバックします。

SQLite の既存スレッドは、バージョンが読み取ったときと一致する場合だけ更新します。新しい状態、要約（または `NULL`）、認証済みユーザーの ID、スレッド ID、渡されたバージョンをバインドします。

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

一致する行がなければロールバックして `False` を返します。一致したら、有効な履歴から外れたメッセージに印を付けます。新しいバージョン、更新したスレッドの ID、`[3,4]` などの残ったメッセージ ID の JSON 配列をバインドします。

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

先ほどの `INSERT` で新しいメッセージを追加し、コミットします。`added` が空の場合もスレッドの更新をコミットしてください。

たとえばバージョン 3 でメッセージ 1 と 2 を要約すると、両方の行に `removed_version = 3` が設定されます。すでにバージョン 2 を取得した側は引き続き両方のメッセージを読めます。バージョン 3 を開くと要約と残りの元のメッセージが得られます。

## 有効なメッセージとスレッドの状態を読み込む

開いたままの同じデータベース接続に新しいアダプターを作成します。SDK はモデルを呼び出さずに保存済みの行を読み取ります。このインメモリデータベースを閉じるとデータは破棄されます。

```python
if first.thread_id:
    reopened = SQLiteStorage(db, user_id)
    saved = await agent.restore(first.thread_id, storage=reopened)
    print(saved.history)
db.close()
```

履歴には質問と回答が順に並びます。SQLite の例で `load` をどう実装するか見てみましょう。

まず、認証済みユーザーの ID と要求されたスレッド ID でスレッドを検索します。一致する行がなければ `None` を返します。あれば結果を `row` に保持します。

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

次に、読み取ったバージョンで有効なメッセージを取得します。同じユーザー ID とスレッド ID をバインドし、両方のバージョン照合に `row` のバージョンを使います。2 つのクエリの間に別のリクエストが新しいバージョンを保存しても、スレッドとメッセージの整合性を保てます。

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

最後に `row` と 2 番目のクエリで取得した順序付きメッセージ（`rows`）を組み合わせてスレッドを復元します。この例では [messages.py](../../examples/storage/messages.py) が圧縮形式を解釈せずに、JSON オブジェクトとして保存したメモをデコードします。ランタイムはターンを読み込むときに、許容する項目が限定された v1 形式を検証し、未対応のメモを無視します。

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

上の空席照会はバージョン 1 で終わります。[予約変更](../python/storage.md#save-even-when-there-are-no-new-messages)もメッセージは 2 件ですが、保存が 4 回必要なためスレッドはバージョン 4 に達し、処理記録を保持します。メッセージ数からバージョンを推測したり、確認メッセージから処理記録を再構築したりしないでください。

圧縮に成功すると、`load` は要約に含めた最後のメッセージより後の原文だけを返します。要約なしで古いメッセージが会話から外れることもあるため、この例では保存したバージョンでメッセージを選びます。たとえば圧縮の失敗後に SDK が履歴を短縮したり、新しいリクエストが期限切れの提案に取って代わったりする場合があります。

アプリはアーカイブ全体を別途検索できます。`agent.restore()` メソッドは保持された会話と最新の結果を返します。両テーブルにアクセス制御を適用してください。

## アーカイブを 1 ページずつ読み取る

履歴画面では `load` とは別にアーカイブを照会します。リクエストごとに予約へのアクセス権を確認します。認証済みユーザーの ID、スレッド ID、現在のページの最小メッセージ ID をバインドします。最初のページはカーソル条件を省略します。

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

各ページを逆順にしてから表示します。アーカイブには現在のスレッドから外れたメッセージも含まれます。両テーブルに同じ保持・削除ルールを適用します。

[ストレージ API](../reference/python-storage.md)
