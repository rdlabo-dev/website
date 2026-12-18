---
title: "Python Agent API"
sourceRevision: cdf7d02809a5397b2a84f29dd19529a1e6d6d0cb5cfb80ef0df93f2035b748ba
---

実行できるサンプルは[空席検索](README.md#ask-about-a-table)をご覧ください。

## Agent

```python
from agent_inside import Agent

agent = Agent(model, reviewer=None, tools=(), actions=(), proposals=(),
              approve=None, contract_version=None, enabled=None, storage=None)
```

位置引数にできるのは `model` だけです。[Chat Completions モデル](providers/README.md) または [独自のプロバイダー](providers/README.md#implement-the-provider) を渡してください。既定ではモデルが提案をレビューします。別のプロバイダーを使う場合は `reviewer` を渡します。`Agent(None)` は推論せずにジャーナルから処理を再開し、生成が必要な場合は `TypeError` を送出します。

- `tools` に[読み取り関数](tools.md)を登録します。各関数を呼び出し元が利用できるサービスに紐付けてください。
- `enabled(name, context)` は同期でも非同期でも構いません。ツールを公開して実行を許可するにはリテラルの `True` を返します。個々のレコードへのアクセス権はハンドラーで確認してください。
- `actions` に書き込み、`proposals` に[下書き](tools.md#draft-a-change)を登録します。すべてのコレクションを通じて名前は一意にしてください。
- `storage` でホスト側のロックを使う[永続スレッド](conversations.md#recover-after-a-restart)を有効にします。
- バージョン管理のない書き込みは `approve(name, args)` が `True` を返した場合だけ実行できます。
- `contract_version` に空でない文字列を指定すると、すべてのアクションがキーワード専用引数 `expected_version` を受け取ります。[`approve(pending)` とジャーナル](confirmation.md) を使ってプレビューの内容が完全に一致することを確認します。

## authorized_tools

`authorized_tools(requirements, *, current, scopes)` は、呼び出し可能なオブジェクトと空でない権限リストを対応付けたマップから関数を選択します。呼び出し元は、現在の所属先と認証情報のスコープの両方で、必要な権限をすべて持つ必要があります。結果を `Agent(..., tools=...)` または [MCP サーバー](mcp.md) に使用します。

## Agent.run

```python
result = await agent.run(question, context=None, output=None, max_steps=5, routing=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

質問はテキストで渡します。それ以外はすべてキーワード専用引数です。

| オプション | 目的 |
| --- | --- |
| `context` | 今回の実行で使うホストのサービスです。ツール、プレビュー、承認コールバックのキーワード専用引数 `context` がこの値を受け取ります。 |
| `output` | モデルの最終回答に適用する[公開用の結果の型](tools.md#validate-a-read-result)です。 |
| `prior` | この会話の過去の `(question, answer)` の組を渡します。 |
| `max_steps`, `max_tokens`, `max_parallel_reads` | ステップ数、トークン使用量、同時読み取り数を制限します。トークンを計上するには使用量を計測できるプロバイダーが必要です。 |
| `routing`, `steering` | モデル選択を設定するか、実行中に訂正を渡します。[バインディングのプロトコル](../../runtime/README.md#use-the-installed-python-wheel)を参照してください。 |
| `operation`, `journal` | 同じ操作 ID とジャーナルを再利用して[失われた応答を復元](../../runtime/README.md#recover-a-lost-write-response)します。 |
| `budget` | [アプリケーションのアカウント](../../runtime/README.md#reserve-and-settle-a-private-test-account)に対する料金を予約し、精算します。 |
| `on_event`, `run_id` | 進捗を監視し、イベントを関連付けます。実行 ID は個々の呼び出しを識別します。書き込みの復旧には `operation` を使います。 |

## 構造化された回答

```python
from typing import TypedDict

class StockCard(TypedDict):
    sku: str
    available: int

async def inventory_card(agent, shop):
    result = await agent.run("How many red bottles?", context=shop, output=StockCard)
    return result.output
```

モデルには JSON で回答するよう指示が渡ります。JSON が不正な場合やスキーマに一致しない場合は、残りのステップ数とトークン数の範囲で、レビューの前に修正を求めます。上限に達したら `finish_reason` を確認してください。不正な回答は履歴に残りません。これまでモデルの回答形式が不正なときに `ValueError` を捕捉して再試行していた場合、そのループは削除してください。正常な回答では `text` に JSON が、`output` に解析済みの値が入ります。承認のために処理が中断された場合や、アプリから書き込みの処理結果が返った場合には、モデルの構造化された回答はありません。終了理由を確認してください。形式を検証するだけでは、業務上の事実が正しいかどうかは確認できません。

完了した回答を後続のターンに引き継ぐには[スレッド](conversations.md)を使います。

## Agent.stream

`async for event in agent.stream(question, **options)` で反復処理します。`on_event` を除き、`run` と同じオプションを使います。最終的な `event["result"]` を含むのは `run.completed` だけです。イテレーターを閉じると未完了の処理がキャンセルされます。[進捗の例](providers/README.md#progress-and-independent-review)を参照してください。

## Agent.handle

Starlette をインストールし、認証済みの POST ルートから `await agent.handle(request, context=shop)` を返します。リクエストには文字列の `message` だけを含む JSON オブジェクトを送信します。アダプターは 1 MiB を超える本文や余分なフィールドを拒否します。SSE を使うには `Accept: text/event-stream` を指定します。回答が含まれるのは最後のイベントだけです。

型付きの結果を返すには、`output` と、公開する内容を選んで辞書を返す同期関数 `serialize` を指定します。[在庫の例](../../examples/python/screen.py)では、どちらの形式でも同じ在庫カードを表示します。下書きを表示する場合、すべての引数を公開できるときに限り `serialize_proposal=lambda draft: draft["args"]` を渡します。それ以外の場合はフィールドを個別に選んでください。既定では下書きの値はサーバーの外に送信されません。認証、レート制限、アプリ固有のリクエスト解析はホスト側が担います。独自のリクエスト本文を扱う場合は `run` または `stream` を直接使ってください。

## 実行結果

`result.text` を表示する前に `result.status` を確認します。確認待ちの場合、ステータスは `interrupted`、`finish_reason` は `confirmation_required` です。失敗した場合は `finish_reason`、`error_code`、`retry_after_ms` を確認します。`run_id` を使って結果と進捗イベントを関連付けます。

`result.usage` から `input_tokens`、`output_tokens`、`total_tokens`、`cost` を読み取ります。`result.usage.calls` の各項目には処理段階とトークン数が記録され、料金が分かる場合は米ドル額も 10 進数の文字列で記録されます。`result.trace` には実行時のイベントが順番に入ります。これらの情報はサーバー内に留めてください。値がない場合（`None`）は量が不明です。
