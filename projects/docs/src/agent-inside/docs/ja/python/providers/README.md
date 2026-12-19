---
title: "接続先を選ぶ"
sourceRevision: 193f856a665f2368d66f614e8f72348116dc377df8d9a03315f42b7d3e446b7b
---

モデルを切り替えても[同じツール](../tools.md)を使えます。互換エンドポイントには Chat Completions アダプターを使います。独自の通信方式を使う場合は `generate` と `review` を実装します。

## Chat Completions モデルに接続する

[`chat` の追加依存関係をインストール](../README.md)し、サーバーに `OPENROUTER_API_KEY` と `OPENROUTER_MODEL` を設定します。[空席検索](../README.md)のように接続を `Agent(model=model, tools=[tables])` に渡します。実際のリクエストには料金がかかる場合があります。

```python
import os
from agent_inside.providers import openai_compatible

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
```

モデルは関数呼び出し、呼び出す関数の強制指定、`parallel_tool_calls=False` に対応している必要があります。レビューごとに、ランタイムの評価基準を含む別のリクエストを送ります。同じエンドポイントの別のモデルでレビューする場合は `reviewer="another-model-id"` を設定します。バージョンを含む、信頼できる HTTPS の API ルートを指定してください。アダプターが `/chat/completions` を付け加えます。

トークン数と費用は[結果のフィールドと使用量](../api.md#result)をご覧ください。

## 進捗と独立したレビュー

別々のエンドポイントを使う場合、生成とレビューをそれぞれのプロバイダーに紐付けます。会話と根拠は権限のあるレビュー担当にのみ送信します。HTTP 接続を再利用するには、アプリが管理する `httpx.AsyncClient` を `client=` で `openai_compatible` に渡します。すべての実行後にアプリでクライアントを閉じます。指定しなければアダプターがリクエストごとに作成して閉じます。

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    class Provider:
        generate = model.generate
        review = reviewer.review

    agent = Agent(Provider())
    async for event in agent.run_streamed(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

精算済みの結果が含まれるのはストリームの最終イベントだけです。それより前のイベントでは進捗のメタデータを取得できます。反復処理を途中で終了する可能性があれば `contextlib.aclosing` を使ってください。Python のタスクをキャンセルした場合には引き続き `CancelledError` が送出されます。復旧した実行を関連付けるには、信頼できる不透明な `run_id` を再度渡します。操作の識別子とは分けて管理してください。`status` が、確認が必要なら `interrupted`、プロバイダー障害なら `error` であることを確認してください。詳しい `finish_reason` も引き続き利用できます。詳細は `error_code` と `retry_after_ms` を確認してください。

## プロバイダーを実装する

どちらのメソッドも同期・非同期に対応します。アダプターがモデルを呼び出し、応答を Python の値に変換します。ターンごとのホストの指示は `system` と `rubric["instructions"]` に含まれます。ユーザーメッセージとは分けてください。

- `generate(question, *, tools, history, tier, system)` は提供するツールを名前をキーとして受け取ります。ランタイムの上限を受け取るには任意のキーワード専用引数 `max_parallel_reads` を宣言します。組み込みの Chat Completions アダプターは上限が 1 の場合、逐次呼び出しを要求します。`tier` をモデルに対応付け、指示、会話、ツールを渡します。`{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` や `{"text": "12 red bottles"}` などの提案を返します。ランタイムが受理した呼び出しを実行し、次の生成時に `history` で結果を渡します。
- `review(question, proposal, *, tools, history, rubric)` は **1 つ**の呼び出し（`{"name": "stock", "args": {"sku": "red"}}`）または回答（`{"text": "..."}`）を受け取ります。質問、評価基準、根拠と照合してください。`tools` マップには現時点で利用できるツールのみが含まれます。戻り値の型を宣言した読み取りには `outputSchema` も含まれます。`"accept"` または `"retry"` などの訂正を求める判定を返します。`"arguments"` は呼び出しにだけ使用します。実際のアダプターでは独立したレビューが必要です。

階層を選択するにはプロバイダーに `classify(question)` を実装できます。復旧中やターンの残り予算がない場合、ランタイムは分類を省略します。階層ごとの固定料金は `provider.rates` に設定します。

トークンを制限する場合は、分類、生成、レビューの各結果を `agent_inside` の `Metered(value, tokens)` で包みます。すべての計測値が揃わなければ総トークン数は不明です。入力型、判定、料金、プロバイダーの障害、以前のターンは[バインディングのリファレンス](../../../runtime/README.md#use-the-installed-python-wheel)を参照してください。
