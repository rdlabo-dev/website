---
title: "エージェント · Python"
sourceRevision: 684559322b49f93e3c027e3d58f2dcb04d7952176a24e920bf6f5743782fab6a
---

エージェントはモデルを使って質問に回答し、ツールを呼び出します。この例では非同期ハンドラー内で[設定済みのモデル](models.md)とアプリの [tables 関数](README.md#read)を使います。

## run

```python
from agent_inside import Agent

agent = Agent(model, tools=[tables])
result = await agent.run("Which times are available for four?")
if result.finish_reason == "completed":
    print(result.text)
```

読み取り専用ツールだけの場合、`run` はストレージが設定されていてもスレッドを作成しません。アプリの履歴を再利用するには、許可された質問と回答のペアを `prior` として渡します。

アクションを持つエージェントにはストレージと契約バージョンを用意します。質問だけでも `agent.run` を呼ぶたびにスレッドが始まります。ターンの完了だけでは書き込みを確認できません。`result.action_status` を確認してください。

## thread

```python
thread = agent.thread()
await thread.run("A table for four?")
await thread.run("How about six?")
```

スレッドは既定で履歴をメモリに保持します。ストレージを使う場合は `agent.thread(id=id)` で開き直せます。ストレージの範囲を認証済みの所有者と対象リソースに限定し、リクエストごとにコンテキストを再構築してください。[共有ストレージ](../../test/worker.py)を使えば、別のインスタンスでも保存済みの区切りから再開できます。実行中のモデル呼び出しを途中から再開することはできません。

## 承認と復旧

アクションでは、表示した提案に対する判断を `await thread.resume(action_id=action_id, approved=approved)` に渡します。応答が失われた場合は、再試行する前に `await thread.restore()` を使います。[モデルなしのエージェント](drafts.md#draft-a-change-in-an-existing-form)でも、名前を指定してアクションを提案し、そのスレッドを ID で開き直せます。

## handle

`await agent.handle(scope, receive, send, context=context)` は ASGI リクエストを処理します。[HTTP](../guides/http.md) ではチャット、承認、復旧に 1 つの認証済み POST ルートを使います。

[Python リファレンス](../api/python.md#agent) · [会話の制限](../../BUILD.md#paging-and-conversation-limits)
