---
title: "エージェント · Python"
sourceRevision: 9af3eee2abfb423cb61120a8ebd9b3f35ed5aadae1b85e2a3f7367e932eb2379
---

エージェントを使うと、モデルがツールを呼び出せます。ここではモデルが質問から人数を読み取り、`tables` が空き時間を返します。

## Agent()

サーバーに `OPENAI_API_KEY` を設定します。この例を実行すると有料のリクエストが発生します。

```sh
python -m pip install agent-inside==0.3.0 openai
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
        if result.finish_reason == "completed":
            print(result.text)

asyncio.run(main())
```

`chat.py` として保存し、Python 3.12 以上で `python chat.py` を実行します。回答には 19:00 と 20:00 が含まれるはずです。

| オプション | 用途 |
| --- | --- |
| `model` | ツール呼び出しに対応したモデルを使います。フォームからの提案や復旧では省略します。 |
| `tools` | デコレーターを付けた関数のリストです。このエージェントに必要な操作だけを渡します。 |
| `reviewer` | 既定ではチャットのモデルが呼び出しをレビューします。[別のモデルを選ぶ](models.md#choose-a-separate-reviewer)。 |
| `storage` | リクエストをまたいで会話を開き直します。アクションには永続ストレージが必要です。 |
| `version` | 保存済みの契約を識別します。アクションでは必須です。 |

<a id="async-run"></a>

## async agent.run()

1 ターン実行します。回答を使う前に `result.finish_reason` を確認します。

| 値 | 対応 |
| --- | --- |
| `completed` | `text` または型付きの `output` を読み取ります。書き込みでは `result.action_status` を確認します。 |
| `interrupted` | プレビューを表示し、判断を待ちます。 |
| `outcome_unknown` または `thread_conflict` | 再試行する前に保存済みの状態を確認します。 |
| `limit`、`max_steps`、`error` | タスクが成功したと決めつけず、停止に対処します。 |

アクションが拒否されても、ターンは正常に終了することがあります。書き込みの完了を確認できるのは `action_status` が `completed` のときだけです。

<a id="thread"></a>

## agent.thread()

`agent.thread()` で会話を始めます。モデルのないエージェントは保存済みの会話を開き直すことだけができます。

### async thread.run()

追加の質問には同じスレッドを使います。クライアントを開いた状態で `async with` ブロック内で実行してください。

```python
thread = agent.thread()
await thread.run("Which times are available for four tonight?")
follow_up = await thread.run("What about six?")
```

最初の回答には 19:00 と 20:00 が含まれるはずです。6 人で利用できるのは 20:00 だけです。

### スレッドはいつ保存されるか

| 呼び出し | 保持期間 |
| --- | --- |
| 読み取りのみの `agent.run` | ストレージを設定してもスレッドはありません。アプリで履歴を管理する場合は質問と回答のペアを `prior` として渡します。`prior` を `thread.run` に渡すと `thread_conflict` が返ります。 |
| `thread.run` | 既定ではメモリに保持します。後で会話を開き直すにはストレージを設定します。 |
| アクションを利用できる `agent.run` | 質問だけでも呼び出すたびに新しいスレッドが作成されます。 |

`agent.thread(id=id)` で開き直します。ストレージの範囲を認証済みの所有者と対象リソースに限定してください。リクエストごとに許可されたツールとコンテキストを再構築します。中断したモデル呼び出しは途中から再開できません。

## 承認と復旧

これらのメソッドは[アクション](approval.md#define-an-action)を持つスレッドでのみ使えます。ここでは `context` がアクセスを許可された予約を識別します。

### async thread.resume()

利用者の判断を、本人に表示した提案のアクション ID と一緒に送信します。

```python
result = await thread.resume(action_id=action_id, approved=approved, context=context)
```

### async thread.restore()

応答が失われた場合は、変更を再試行する前に最後に保存した状態を確認してください。

```python
result = await thread.restore(context=context)
```

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context)` で ASGI リクエストを処理します。チャット、承認、復旧に 1 つの [HTTP エンドポイント](../guides/http.md)を使います。モデルがなくても保存済みのアクションは再開または復元できます。質問には `thread_conflict` が返ります（JSON では HTTP 409）。

[Python リファレンス](../reference/python.md#agent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
