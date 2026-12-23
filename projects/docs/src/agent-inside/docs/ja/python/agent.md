---
title: "エージェント · Python"
sourceRevision: 8b3241ffdd1375c2d44557e6702cf7989efd95f4ed4400b31d3792ceb6519778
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

回答には 19:00 と 20:00 が含まれるはずです。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `model` | [チャットモデル](models.md) | はい | — | 応答を生成するか、ツールの呼び出しを提案します。 |
| `tools` | デコレーターを適用した関数のシーケンス | いいえ | 空 | このエージェントに必要な操作だけを登録します。 |
| `reviewer` | [レビュアー](models.md#choose-a-separate-reviewer) | いいえ | チャットモデル | 呼び出し案をレビューします。 |
| `version` | string | アクションがある場合 | なし | 保存した契約を識別します。 |
| `logger` | [ロガー](../guides/context.md#observing-calls) | いいえ | なし | 診断情報を記録します。 |

<a id="async-run"></a>

## async agent.run()

質問を渡し、オプションはキーワード引数で指定します。モデルに何が見えるかは[コンテキストと履歴](../guides/context.md)を参照してください。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `question` | string | 質問のターン | — | ユーザーのメッセージ。 |
| `context` | アプリが定義 | ツールが必要とする場合 | なし | 現在の権限とサービスを渡します。 |
| `storage` | [スレッドのストレージ](approval.md#thread-storage) | アクションまたは保存するスレッド | なし | 現在の呼び出し元に紐付けてターンを保存します。 |
| `thread_id` | UUID 文字列 | 追加の質問 | ストレージがあれば新規スレッド | 保存済みの会話を続けます。 |
| `prior` | 文字列のペア | いいえ | 空 | 最初のターンに質問と応答の組を渡します。 |
| `instructions` | string | いいえ | なし | このターンで使う、信頼できるアプリからの指示。 |
| `ephemeral` | JSON オブジェクト | いいえ | なし | このターンでモデルに見せる情報。 |
| `files` | [添付ファイル](inputs.md#files) | いいえ | 空 | ファイルを順番に送ります。 |
| `output` | Python の型 | いいえ | テキスト | [型付きの応答](inputs.md#output)を求めます。 |
| `on_progress` | コールバック | いいえ | なし | `generate`、`review`、`read` のいずれかを受け取ります。 |
| `token_budget` | 整数 | いいえ | 予算の指定なし | 生成とレビューのトークン数を制限します。 |
| `preview` | Boolean | いいえ | `True` | 人による承認を求めます。変更できるのはホストだけです。 |
| `approval_timeout_ms` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値。 |

### 判断を送信する

質問は省略します。以下のフィールドと、同じ範囲に限定した `storage`、最新の `context` だけを渡してください。[承認と復旧](#approval-and-recovery)を参照してください。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `action_id` | string | はい | — | 表示中の提案の ID を使います。 |
| `action` | string | はい | — | 選択後に `approve` または `reject` を送ります。 |

### 結果

`result.status` でアプリの次の処理を決めます。

| ステータス | 対応 |
| --- | --- |
| `completed` | 応答や型付きの回答を `result.output` から読み取ります。 |
| `pending` | 条件が変わった場合も含め、提案を表示して判断を求めます。 |
| `executed` | `output` の公開用の確認メッセージを表示し、レコードを再読み込みします。 |
| `rejected` | 利用者が拒否しました。レコードは変更しません。 |
| `not_executed` | 書き込まれなかったことをサービスが確認しました。変更を提案する前に再読み込みします。 |
| `outcome_unknown` | 再試行する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。 |

| プロパティ | 型 | 取得できる条件 |
| --- | --- | --- |
| `status` | string | 常に取得できます。上記の 6 つのステータスを参照してください。 |
| `thread_id` | string | 保存用のスレッド ID が返された場合。 |
| `output` | テキストまたは型付きの回答 | `completed` では回答、`executed`、`rejected`、`not_executed` では処理記録のテキストが返ります。 |
| `action_id` | string | 承認待ちの提案または処理記録。 |
| `tool_id` | string | 承認待ちの提案のみ。アクション定義を識別します。 |
| `summary` | string | 承認待ちの提案のみ。 |
| `changes` | オブジェクト | 承認待ちの提案のみ。 |
| `warnings` | 文字列のリスト | 承認待ちの提案に任意で含まれます。 |
| `expires_at` | 整数 | 承認待ちの提案のみ。ミリ秒単位の Unix 時刻。 |

`agent_inside` の `AgentError` を捕捉し、`reason` と `limit_reason` を確認します。アプリの例外は別に伝わります。書き込みを再試行する前に[復旧手順を選びます](../guides/recovery.md#stopped-turns)。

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

[予約アクションを設定したエージェント](approval.md#request-approval-from-chat)を使います。認証済みの利用者の `context` と、範囲を限定した `storage` はアプリが渡します。

```python
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

`initial.status` が `pending` なら、アプリは利用者の判断を求めます。対象、変更内容、警告、有効期限を表示し、復旧に備えてスレッド ID とアクション ID を保存します。利用者が**承認**または**拒否**を選ぶまで待ちます。ダイアログを閉じると提案は承認待ちのままです。

利用者が選択したら、同じ予約へのアクセス権を再取得し、`agent.run(action_id=action_id, action=action, context=context, storage=storage)` で[判断を送信します](approval.md#confirm-or-decline)。条件が変わった場合は新しい提案を表示して改めて判断を待ちます。書き込みを確認できるのは `executed` の場合だけです。

追加の質問には `agent.run(question, thread_id=thread_id, context=context, storage=storage)`、復旧には `await agent.restore(thread_id, context=context, storage=storage)` を使います。

復元に使うのはスレッド ID、`context`、`storage` だけです。現在の提案、処理記録、結果が不明であることを示す値のいずれかが返ります。操作がない場合は `None` が返ります。

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

チャット、承認、復旧を [1 つの HTTP エンドポイント](../guides/http.md)で扱います。判断の処理と復旧ではモデルを呼び出しません。

`await agent.handle(scope, receive, send, context=context, storage=storage)` は応答を送信し、`None` を返します。

| ASGI の必須引数 | 型 | 用途 |
| --- | --- | --- |
| `scope` | 辞書 | HTTP リクエストのメタデータ。 |
| `receive` | 非同期の呼び出し可能オブジェクト | リクエストイベントを読み取ります。 |
| `send` | 非同期の呼び出し可能オブジェクト | 応答イベントを送ります。 |

ホストのオプションは `context`、`storage`、`instructions`、`ephemeral`、`token_budget`、`preview`、`approval_timeout_ms` で、[既定値は質問時と同じ](#async-run)です。

[Python リファレンス](../reference/python.md#agent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
