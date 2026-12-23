---
title: "エージェント · Python"
sourceRevision: 93bdf91b27ccb26de1c9a982ee2ce567be98533655d0ed3e4e749a208cd89459
---

エージェントを使うと、モデルがツールを呼び出せます。ここではモデルが質問から人数を読み取り、`tables` が空き時間を返します。

## Agent()

サーバーに `OPENAI_API_KEY` を設定します。この例を実行すると有料のリクエストが発生します。

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

`chat.py` として保存し、Python 3.12 以上で `python chat.py` を実行します。回答には 19:00 と 20:00 が含まれるはずです。

| オプション | 用途 |
| --- | --- |
| `model` | チャットに必要です。フォームはアクションを直接呼び出します。 |
| `tools` | デコレーターを適用した関数のリストです。このエージェントに必要な操作だけを渡します。 |
| `reviewer` | 既定ではチャットモデルが呼び出しをレビューします。[別のモデルを選択](models.md#choose-a-separate-reviewer)できます。 |
| `version` | 保存済みの契約を識別します。アクションに必要です。 |

<a id="async-run"></a>

## async agent.run()

`result.status` でアプリの次の処理を決めます。

| ステータス | 対応 |
| --- | --- |
| `completed` | 応答や型付きの回答を `result.output` から読み取ります。 |
| `pending` | 条件が変わった場合も含め、提案を表示して判断を求めます。 |
| `executed` | `output` の公開用の確認メッセージを表示し、レコードを再読み込みします。 |
| `rejected` | 利用者が拒否しました。レコードは変更しません。 |
| `not_executed` | 書き込まれなかったことをサービスが確認しました。変更を提案する前に再読み込みします。 |
| `outcome_unknown` | 再試行する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。 |

失敗する可能性のある呼び出しは `try/except` で囲みます。スレッドの競合、予算の超過、ステップ数の上限到達、最終回答の不備で標準の `RuntimeError` が発生します。詳細は[ターンのログ](../guides/context.md#observing-calls)で確認します。アプリの例外は呼び出し元に伝わります。応答が失われた場合は、再び書き込む前にスレッドを復元します。

<a id="thread"></a>

## 追加の質問

読み取り専用のターンも含めて会話を保存するには `storage` を渡します。会話を始めるときは `thread_id` を省略し、追加の質問には `thread_id` に返された UUID を渡します。呼び出しごとにストレージの範囲を認証済みのユーザーとリソースに限定します。エージェントを安全に共有できるのは、ツールとコンテキストもその範囲を守る場合だけです。

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

読み取り専用の単発のターンでは `storage` を省略します。アプリで履歴を管理している場合は質問と回答の組を `prior` に渡します。これらの組は最初のターンだけで使われます。ストレージを使う場合、SDK は渡された組をスレッドにコピーせず、新しい質問と回答を保存します。`thread_id` を指定した追加の質問では、スレッド自身の履歴を読み込むため `prior` は指定できません。

## 承認と復旧

[アクション](approval.md#define-an-action)では、認可済みのコンテキストとストレージをリクエストごとに渡します。プレビュー全体を表示してから、本人が見た ID と明示的な判断を送ります。応答が失われた場合は `agent.restore` で最後に保存した状態を読み取ります。

```python
result = await agent.run(message, context=context, storage=storage)
if result.status == "pending":
    approved = await confirm_in_app(result)
    return await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

追加の質問には `agent.run(question, thread_id=thread_id, context=context, storage=storage)`、復旧には `await agent.restore(thread_id, context=context, storage=storage)` を使います。

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context, storage=storage)` で ASGI リクエストを処理します。チャット、承認、復旧を [1 つの HTTP エンドポイント](../guides/http.md)で扱います。判断の処理と復旧ではモデルを呼び出しません。

[Python リファレンス](../reference/python.md#agent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
