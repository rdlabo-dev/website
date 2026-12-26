---
title: "TypeScript ストレージアダプター"
sourceRevision: "88255904c3414becd800c0ebca45124764d8ab9d0b6717d597d9bff3bb8ff981"
---

各関数は [`ThreadStorage`](typescript-storage.md#threadstorage) インターフェイスを実装したオブジェクトを返します。各スレッドの最新スナップショットを保存するには、これを `storage` として `agent.run()` の第 2 引数に渡します。

| ストレージ | 呼び出し | インポート元 |
| --- | --- | --- |
| メモリ | [`memoryStorage()`](#memorystorage) | `@agent-inside/core` |
| Redis / Valkey | [`redisStorage(client, options?)`](#redisstorage) | `@agent-inside/core/redis` |
| Cloudflare Durable Objects | [`durableStorage(store, options?)`](#durablestorage) | `@agent-inside/core` |
| IndexedDB | [`webStorage(options?)`](#webstorage) | `@agent-inside/core` |

## ストレージキー

外部ストレージを使う 3 つのアダプターは、任意の `options` オブジェクト（型は `{ prefix?: string }`）を受け取ります。既定値は `{}` です。

| `prefix` プロパティ | ストレージのキー |
| --- | --- |
| 省略（既定値は `'agent-inside'`） | `agent-inside:<thread ID>` |
| `'user:U1'` | `user:U1:<thread ID>` |
| 空文字列 `''` | `<thread ID>` |

ユーザーごとにスレッドを分離するには、アプリで認証済みの本人情報から接頭辞を決めます。再読み込みにも同じ接頭辞を使います。

## `memoryStorage()`

この関数に引数はありません。呼び出すたびに新しい `Map` が作られます。同じプロセスでユーザーの会話を扱う間は同じインスタンスを再利用してください。プロセスが終了するとデータは失われます。

## `redisStorage()`

第 1 引数 `client` には接続済みの `node-redis` クライアントが必要です。`eval(script, { keys, arguments })` メソッドを備えている必要があります。任意の第 2 引数で[ストレージキー](#storage-keys)を設定します。

```ts
import { redisStorage } from '@agent-inside/core/redis'

const storage = redisStorage(client, { prefix: 'user:U1' })
```

読み書きの両方で Lua スクリプトを実行します。スクリプトを許可する書き込み可能なプライマリに接続してください。[Redis と Valkey の例](../../examples/storage/README.md#redis-and-valkey)を参照してください。

## `durableStorage()`

第 1 引数 `store` は必須です。Durable Object 内では `ctx.storage` を渡します。これには `get()` と `transaction()` メソッドがあります。任意の第 2 引数で[ストレージキー](#storage-keys)を設定します。

```ts
import { durableStorage } from '@agent-inside/core'

const storage = durableStorage(ctx.storage)
```

アダプターはバージョンの確認と更新を 1 回のトランザクションで行います。同じスレッドへのリクエストは[同じ Durable Object](../../examples/storage/README.md#cloudflare-durable-objects) に送ります。

## `webStorage()`

任意の第 1 引数で[ストレージキー](#storage-keys)を設定します。アダプターは `threads` オブジェクトストアを使います。これは IndexedDB の `agent-inside:threads` データベースにあります。IndexedDB がない場合、この関数は呼び出し時に `Error: IndexedDB is unavailable` をスローします。

ブラウザーの利用者はスナップショットの読み取りや変更ができます。このアダプターの利用は[架空のデータを使うデモ](../../examples/storage/README.md#browser-demos)に限定してください。
