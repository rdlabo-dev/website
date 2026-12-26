---
title: "Python ストレージアダプター"
sourceRevision: "c18532c4d554298842bab6e34a1049cf6a946ab0e115988fb93f26f878fd3c98"
---

各関数は [`ThreadStorage`](python-storage.md#threadstorage) プロトコルを実装したオブジェクトを返します。`storage` として `agent.run()` に渡すとスレッドごとの最新スナップショットを保存します。

| ストレージ | 呼び出し | インポート元 |
| --- | --- | --- |
| メモリ | [`memory_storage()`](#memory_storage) | `agent_inside` |
| Redis / Valkey | [`redis_storage(client, *, prefix="agent-inside")`](#redis_storage) | `agent_inside.redis` |

## `memory_storage()`

引数はありません。呼び出すたびに独立したストレージを作ります。1 つのイベントループ内で同じユーザーの会話には同じインスタンスを再利用します。プロセスが終了するとデータは消えます。

```python
from agent_inside import memory_storage

storage = memory_storage()
```

## `redis_storage()`

| 引数 | 型 | 必須 | 既定値 |
| --- | --- | --- | --- |
| `client` | 非同期 `eval(script, numkeys, *keys_and_args)` メソッドを持つクライアント | はい | — |
| `prefix` | `str`、キーワード専用 | いいえ | `"agent-inside"` |

読み書きとも Lua スクリプトを実行します。`redis.asyncio` クライアントをスクリプト実行が許可された書き込み可能なプライマリに接続します。

```python
from agent_inside.redis import redis_storage

storage = redis_storage(client, prefix="user:U1")
```

ユーザーごとにスレッドを分離するには、アプリで認証済みの本人情報から接頭辞を決めます。再読み込みにも同じ接頭辞を使います。

| `prefix` 引数 | ストレージのキー |
| --- | --- |
| 省略 | `agent-inside:<thread ID>` |
| `"user:U1"` | `user:U1:<thread ID>` |
| 空文字列 `""` | `<thread ID>` |

クライアント作成とストレージ設定は [Redis と Valkey の例](../../examples/storage/README.md#redis-and-valkey)を参照してください。
