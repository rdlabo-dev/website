---
title: "TypeScript ストレージ"
sourceRevision: "58da7731391f0157eaf23248316952ea5f33e2f8418e515c58a23694cbacb5d5"
---

`memoryStorage()` で会話用のインメモリストレージを作成します。

```ts id=storage-memory
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
```

Agent Inside はこのストレージに会話履歴とエージェントの実行状態を保存します。アシスタントのメッセージには、最近の検索の入出力が `tools` に含まれることもあります。保存してモデルに送り返してもよいデータだけを返してください。[引き継がれる情報](../reference/context.md#conversation-history)を参照してください。

<!-- text=storage-conversation -->
[空席確認エージェント](README.md#2-use-the-tool-in-chat)に「今夜 4 人で入れますか？」と尋ね、同じ会話（スレッド）で続けて「6 人ならどうですか？」と質問します。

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

最初の質問と回答が保存されているので、エージェントは「6 人ならどうですか？」が今夜の空席についての質問だと理解できます。

質問から回答までのやり取り 1 回がターンです。この 2 ターンを例に、ストレージの仕組みと、アプリに合う保存形式とバックエンドの選び方を説明します。

## 届かなかった初回応答を復元する

既定では SDK がスレッド ID を生成します。初回応答の復元が必要な場合は、アプリで新しい UUID を生成し、送信前にリクエストと一緒に保存します。再起動後もデータが残り、アクセス範囲を限定したストレージを使ってください。

```ts id=storage-first-request
const newThreadId = crypto.randomUUID()
// エージェントを呼び出す前にユーザーのセッションに newThreadId を保存します。
const first = await agent.run('Can you seat four tonight?', { storage, newThreadId })
```

`newThreadId` は `run` または `stream` での最初の質問にだけ使います。既存のチャットを続けるには `threadId` を使います。応答が届かなければ、保存した UUID を使い、初回と同じアクセス範囲のストレージから[会話を復元](agent.md#retrieve-a-conversation)します。再試行の前に保存済みのリクエストと結果を確認してください。

保存済みの UUID で再び作成を試みると `thread_conflict` が発生します。同時に複数のリクエストがあると、どちらもモデルの呼び出しやツールによる読み取りを実行し得ますが、スレッドを作成できるのは 1 件だけです。記録がない場合でも最初のリクエストは処理中かもしれません。別の変更を送る前に元の操作を確認してください。

## ストレージの仕組み

`storage` オブジェクトは `agent.run()` に渡すもので、[`ThreadStorage`](../reference/typescript-storage.md#threadstorage) を実装しています。

同じ 2 メソッドを実装していれば、`agent.run()` の呼び出し方を変えずに保存形式やバックエンドを切り替えられます。

| 非同期メソッド | 処理内容 | 戻り値 |
| --- | --- | --- |
| `load(id)` | スレッド ID に対応する会話履歴と実行状態を読み取る | `Thread`、スレッドがなければ `undefined` |
| `save(id, thread, added)` | スレッドの状態と新しいメッセージをまとめて保存する | 成功時に `true`、書き込み競合時に `false` |

両方とも SDK が呼び出します。最初の質問と回答を `save()` で保存します。「6 人ならどうですか？」と聞かれると `load()` で同じスレッドを読み、回答後に `save()` で更新します。

保存に成功するたびにスレッドのバージョンが 1 増えます。最初の回答後は 1、2 回目の回答後は 2 です。

`context` にユーザー ID を渡すだけではスレッドへのアクセスは制限されません。アプリで権限を確認し、読み書きできるスレッドを制限します。

## 保存形式を選ぶ

会話が長くなると SDK は[古いやり取りを要約してモデルに送る履歴を圧縮](../reference/context.md#long-conversations)することがあります。それでもチャット UI では最初の質問「今夜 4 人で入れますか？」の原文を表示したい場合があります。

圧縮後も元のメッセージが必要かどうかで形式を選びます。

| 形式 | 保存単位 | 圧縮後 |
| --- | --- | --- |
| [スナップショット](#save-thread-snapshots) | スレッドごとに 1 レコード | 上書きすると要約されたメッセージの原文は消える |
| [正規化したレコード](#normalize-threads-and-messages) | スレッドの状態と各メッセージを別々のレコードに保存 | 追記するので原文を保持して検索できる |

どちらも `load()` は `Thread` を返します。たとえば SQLite では 1 行にスナップショットを保存することも、複数テーブルにデータを正規化することもできます。

### スレッドのスナップショットを保存する

会話を続けるには、`thread` 引数で `save()` に渡された実行状態とメッセージをそのまままとめて保存します。このスナップショットはその時点のスレッド全体です。新しいメッセージも含まれているので `added` を別に保存する必要はありません。

環境に合うスナップショットの保存先を選びます。

| 関数 | バックエンド | 主な用途 |
| --- | --- | --- |
| [`memoryStorage()`](#store-conversations-in-memory) | メモリ | ローカル開発とテスト |
| [`redisStorage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | サーバー間で会話を共有 |
| [`durableStorage()`](#store-conversations-in-cloudflare-durable-objects) | Cloudflare Durable Objects | Durable Object 内でのエージェント実行 <!-- feature=storage-durable-objects --> |
| [`webStorage()`](#store-conversations-in-the-browser-with-indexeddb) | IndexedDB | ブラウザーだけで動くデモ <!-- feature=storage-indexeddb --> |

#### メモリに会話を保存する

`memoryStorage()` を呼ぶたびに新しいストレージが作られます。会話を続けるには次の質問でも同じインスタンスを使います。

メモリ内の会話はプロセス終了時に消えます。サーバーレスアプリなど、連続するリクエストを別プロセスが扱う場合は Redis などの共有ストレージを使います。

#### Redis または Valkey に会話を保存する

<!-- text=storage-redis -->
Redis と Valkey の両方に [`redisStorage()`](../../examples/storage/README.md#redis-and-valkey) を使います。接続済みのクライアントを `client` として渡し、認証済みのユーザー ID を `prefix` に含めます。

```diff id=storage-redis
- import { memoryStorage } from '@agent-inside/core'
+ import { redisStorage } from '@agent-inside/core/redis'

- const storage = memoryStorage()
+ const userId = 'U1' // Authenticated user ID
+ const storage = redisStorage(client, { prefix: `user:${userId}` })
```

ユーザー U1 のキーは `user:U1:<thread ID>` です。4 人用の席の質問をサーバー A が処理しても、サーバー B が同じ接頭辞とスレッド ID を使えば「6 人ならどうですか？」に答えられます。

保存先を切り替えてもメモリ上の会話は移行されません。再起動後も会話を残す必要があれば Redis や Valkey の永続化設定を確認します。

#### 会話を Cloudflare Durable Objects に保存する

<!-- feature=storage-durable-objects -->

エージェントが Durable Object 内で動く場合は、オブジェクトのストレージを [`durableStorage()`](../../examples/storage/README.md#cloudflare-durable-objects) に渡します。Durable Object コンストラクターの第 1 引数が `ctx` です。

```diff id=storage-durable-objects
- import { memoryStorage } from '@agent-inside/core'
+ import { durableStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = durableStorage(ctx.storage)
```

たとえばユーザーごとに Durable Object を 1 つ割り当てた場合、「今夜 4 人で入れますか？」と「6 人ならどうですか？」を同じユーザーのオブジェクトに送ります。

`durableStorage()` は 1 回のトランザクションでスレッドのバージョンの確認と更新を行います。Cloudflare Workers KV はこの処理に必要な整合性を保証しません。

#### IndexedDB を使って会話をブラウザーに保存する

<!-- feature=storage-indexeddb -->

[`webStorage()`](../../examples/storage/README.md#browser-demos) を使うと、ブラウザーのデモでページを再読み込みしても会話が残ります。

```diff id=storage-indexeddb
- import { memoryStorage } from '@agent-inside/core'
+ import { webStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = webStorage({ prefix: 'restaurant-demo' })
```

別のタブで会話を続けるには同じブラウザーで同じオリジンのページを開き、同じプレフィックスとスレッド ID を使います。

ブラウザーのストレージ内のデータはユーザーが編集できます。デモでは架空の予約を使い、更新をシミュレートします。

### スレッドとメッセージを正規化する

ユーザー別に会話を一覧表示する予約アプリと、予約別にまとめるアプリとでは、スレッドごとに必要な情報が異なります。

テーブルと列はアプリの要件と既存のデータモデルで決まります。SDK はスキーマを指定しません。自分のテーブルに合わせて `ThreadStorage` を実装します。

上記 2 ターン後に [SQLite の例](#sqlite-example)で保存される内容です。見やすくするためスレッド ID を `T1` に短縮し、一部の列を省きます。

`agent_inside_threads` テーブルにはユーザー U1 の行が 1 つあります。まだ履歴を圧縮していないので `compression` は `NULL` です。

| thread_id | user_id | version | compression |
| --- | --- | ---: | --- |
| T1 | U1 | 2 | `NULL` |

`agent_inside_messages` テーブルには同じスレッド ID の行が 4 つあります。`added_version` 列には各メッセージが初めて現れたスレッドのバージョンが入ります。

| thread_id | message_id | role | content | added_version |
| --- | ---: | --- | --- | ---: |
| T1 | 1 | user | 今夜 4 人で入れますか？ | 1 |
| T1 | 2 | assistant | 19 時と 20 時に空席があります。 | 1 |
| T1 | 3 | user | 6 人ならどうですか？ | 2 |
| T1 | 4 | assistant | 6 人なら 20 時にご案内できます。 | 2 |

#### `ThreadStorage` を実装する

「6 人ならどうですか？」での読み書きを追ってみましょう。

`load()` はスレッド T1 の実行状態とバージョン 1 で有効なメッセージを読み取ります。この時点の [`Thread`](../reference/typescript-storage.md#thread-fields) には最初の質問と回答であるメッセージ 1 と 2 だけが入っています。

エージェントが回答を得ると SDK は次の引数で `save()` を呼び出します。

<!-- text=storage-save -->
| 引数 | 値 |
| --- | --- |
| `id` | スレッド ID `T1` |
| `thread` | 更新済みの実行状態と 4 件のメッセージすべて。`version` フィールドの値は以前のバージョンの 1 のまま |
| `added` | メッセージ 3 と 4、つまり「6 人ならどうですか？」とその回答 |

`thread.messages` の 4 件すべてを挿入すると最初の 2 件の ID が重複します。スレッドのバージョンを 2 に増やし、`added` の 2 件だけを挿入すると上の行が得られます。

圧縮でメッセージが `thread.messages` から外れたら、そのバージョンを `removed_version` に記録します。これで `load()` はそのメッセージを除外し、アプリでは引き続き原文を検索できます。

#### 更新の競合を防ぐ

2 つのリクエストが同じスレッドのバージョン 1 を読んだとします。先に保存したリクエストはバージョンを 2 に進めます。もう一方の更新はバージョン 1 に基づいたままです。

古い情報に基づく書き込みを防ぐため、`save()` はバージョンの確認と更新、新しいメッセージの挿入を 1 つのトランザクションで行います。

- 渡されたバージョンが 0 でスレッドが未作成の場合だけ作成します。
- 既存スレッドは保存済みのバージョンと渡されたバージョンが一致する場合だけ更新します。
- 成功時はバージョンを 1 増やしてコミットし、`true` を返します。競合時は何も書き込まず `false` を返します。

この例では 2 番目のリクエストで `agent.run()` が `AgentError` を送出し、`reason` は `thread_conflict` です。[最新の状態を確認](agent.md#handle-a-stopped-turn)してから対応を決めます。ストレージ自体の障害では `save()` から例外を伝えます。

#### 新しいメッセージがなくても保存する

ユーザーが「予約を 4 人に変更して」と新しい会話を始めます。最初の承認前に料金が 200 ドルから 220 ドルに上がり、ユーザーが修正後の提案を承認します。SDK は `save()` を 4 回呼び出します。

| SDK の保存タイミング | 保存前のバージョン | `thread.messages` の ID | `added` の ID | 保存後のバージョン |
| --- | ---: | --- | --- | ---: |
| 200 ドルの提案を表示 | 0 | [1] | [1] | 1 |
| 修正後の 220 ドルの提案を表示 | 1 | [1] | [] | 2 |
| 承認後に予約を更新するリクエストを 1 つ選ぶ | 2 | [1] | [] | 3 |
| 予約更新の結果を記録 | 3 | [1, 2] | [2] | 4 |

2 回目と 3 回目の保存では `added` が空でもスレッドの状態とバージョンを更新します。どちらかを省略すると修正後の料金や、どのリクエストが予約を更新できるかの記録が失われます。

#### SQLite の例

[MySQL](../../examples/storage/mysql.ts) と [PostgreSQL](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) の例ではアプリのテーブルに対して `load()` と `save()` を実装しています。SQLite を使って正規化した保存先に切り替える方法を紹介します。

<!-- text=storage-sqlite -->
[`sqlite.ts`](../../examples/storage/sqlite.ts) をアプリケーションコードの隣に置き、以下のようにインポートします。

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
`sqliteStorage()` が返すストアはユーザー ID とスレッド ID の両方が一致する行だけを読み書きします。

冒頭の例を実行してから `db.close()` を呼び出します。同じファイルを開き直し、同じユーザー ID でストレージを作成して元のスレッド ID を `load()` に渡すと、4 件のメッセージがすべて返ります。

[SQLite の例でスレッドとメッセージを保存する仕組みを見る](../examples/typescript-storage.md)

## まとめ

会話を続けるには組み込みのスナップショットストレージを使います。圧縮後も原文を検索するならスレッドとメッセージを正規化します。

ストレージは実行状態も保持します。[予約変更の承認を求める](approval.md)と、ユーザーはアプリを閉じ、後で戻って保存済みの提案を確認できます。
