---
title: "Python Agent API"
sourceRevision: 0080293febec8005b16fd6ddc8f55d19016a97f1b9d6c958a3fd89857f33f663
---

実行例は[空席検索](README.md#ask-about-a-table)、公開されているインポートの一覧は[自動生成された API 索引](reference.md)をご覧ください。

## Agent

```python
from agent_inside import Agent

agent = Agent(model, tools=(),
              approve=None, contract_version=None)
```

位置引数にできるのは `model` だけです。[Chat Completions モデル](providers/README.md)または[独自のプロバイダー](providers/README.md#implement-the-provider)を渡します。プロバイダーの `review` メソッドが提案を検証します。`Agent(None)` は推論なしでジャーナルから再開でき、生成が必要な場合は `TypeError` を送出します。

- `tools` に[読み取り関数](tools.md)、書き込み、下書きをまとめて登録します。それぞれを呼び出し元が利用できるサービスに紐付けます。
- `@tool` に `enabled` を設定します。述語は非公開コンテキストを受け取り、同期・非同期のどちらでも構いません。ツールの公開と呼び出しを許可するにはリテラルの `True` を返します。個々のレコードへのアクセス権はハンドラーで確認してください。
- 通常の関数は読み取りです。書き込みには `@tool(kind=ToolKind.ACTION)`、[下書き](tools.md#draft-a-change)には `@tool(kind=ToolKind.PROPOSAL)` を付けます。名前は重複できません。
- `agent.threads(store)` はホスト側のロックを使った[永続スレッド](conversations.md#recover-after-a-restart)用の新しいエージェントを返します。
- バージョン管理のない書き込みは `approve(name, args)` が `True` を返した場合だけ実行できます。
- `contract_version` に空でない文字列を指定すると、すべてのアクションがキーワード専用引数 `expected_version` を受け取ります。[`approve(pending)` とジャーナル](confirmation.md) を使ってプレビューの内容が完全に一致することを確認します。

## Agent.run

```python
result = await agent.run(question, context=None, instructions=None, output=None,
                         max_steps=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

質問はテキストで渡します。それ以外はすべてキーワード専用引数です。

| オプション | 用途 |
| --- | --- |
| `context` | 今回の実行に使うホストサービス。ツール、プレビュー、承認コールバックのキーワード専用引数 `context` がこの値を受け取ります。 |
| `instructions` | このターンの生成とレビューに限って使う信頼できる指示。非公開サービスは `context` に保持します。 |
| `output` | モデルの最終回答の[公開結果型](tools.md#validate-a-read-result)。 |
| `prior` | 会話の以前の `(question, answer)` ペアを渡します。 |
| `max_steps`、`max_tokens`、`max_parallel_reads` | ステップ数、トークン使用量、同時読み取り数の制限。トークンの集計には使用量を計測するプロバイダーが必要です。 |
| `steering` | 実行中に修正を渡します。[バインディングのプロトコル](../../runtime/README.md#use-the-installed-python-wheel)を参照してください。 |
| `operation`、`journal` | 同じ操作 ID とジャーナルを再利用して[失われた応答を復旧](../../runtime/README.md#recover-a-lost-write-response)します。 |
| `budget` | [アプリケーションのアカウント](../../runtime/README.md#reserve-and-settle-a-private-test-account)に対して料金を予約し、精算します。 |
| `on_event`、`run_id` | 進捗を監視し、イベントを関連付けます。実行 ID は個々の呼び出しを識別します。書き込みの復旧には `operation` を使います。 |

既定では 1 ターンに下書き、修正、通信の再試行を含めて 5 回まで生成を試みます。`max_steps=0` にするとモデルの呼び出しを省略します。保存済みの承認処理は引き続き再開できます。最大値は `2**32 - 1` です。

## 並列読み取り

モデルの 1 ステップで許可する読み取りは既定で 1 件です。従来の既定値の 2 件に依存していた場合は `agent.run()` に `max_parallel_reads=2` を渡します。サービスが処理できる範囲で `2**53 - 1` 以下の正の整数を選びます。並列実行できるのは互いに独立した読み取りだけです。ランタイムは呼び出し前にバッチ全体を検査します。上限を超えると 1 ステップを消費し、何も実行しません。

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

## Agent.run_streamed

`async for event in agent.run_streamed(question, **options)` で反復します。`on_event` を除き `run` と同じオプションを使います。最終的な `event["result"]` が含まれるのは `run.completed` だけです。イテレーターを閉じると未完了の処理はキャンセルされます。[進捗の例](providers/README.md#progress-and-independent-review)をご覧ください。

## Agent.handle

Starlette をインストールし、認証済みの POST ルートから `await agent.handle(request, context=shop)` を返します。リクエストには文字列の `message` だけを含む JSON オブジェクトを送信します。アダプターは 1 MiB を超える本文や余分なフィールドを拒否します。SSE を使うには `Accept: text/event-stream` を指定します。回答が含まれるのは最後のイベントだけです。

型付きの結果には `output` と、公開用の辞書を選ぶ同期関数 `serialize` を指定します。[在庫の例](../../examples/python/screen.py)では両形式で同じ在庫カードを表示します。下書きを表示する際、すべての引数が公開可能な場合に限り `serialize_proposal=lambda draft: draft["args"]` を渡します。それ以外は個別にフィールドを選択します。既定では下書きの値はサーバーの外に出ません。認証、レート制限、アプリ固有のリクエスト解析はホストが担います。独自のリクエスト本文には `run` または `run_streamed` を直接使います。

## 実行結果

`result.text` を表示する前に `result.status` を確認します。確認待ちの場合、ステータスは `interrupted`、`finish_reason` は `confirmation_required` です。失敗した場合は `finish_reason`、`error_code`、`retry_after_ms` を確認します。`run_id` を使って結果と進捗イベントを関連付けます。

`result.usage` から `input_tokens`、`output_tokens`、`total_tokens`、`cost` を読み取ります。`result.usage.calls` の各項目には処理段階とトークン数が記録され、料金が分かる場合は米ドル額も 10 進数の文字列で記録されます。`result.trace` には実行時のイベントが順番に入ります。これらの情報はサーバー内に留めてください。値がない場合（`None`）は量が不明です。
