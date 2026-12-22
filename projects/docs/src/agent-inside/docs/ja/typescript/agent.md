---
title: "エージェント · TypeScript"
sourceRevision: 1f3b7c528042069d7a0abe9ccad2c741f157e1506cdb8204f205faa31d1a7946
---

エージェントはモデルを使って質問に回答し、ツールを呼び出します。この例では[設定済みのモデル](models.md)とアプリの [tables 関数](README.md#read)を使います。

## run

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four?')
if (result.finishReason === 'completed') console.log(result.text)
```

読み取り専用ツールだけの場合、`run` はストレージが設定されていてもスレッドを作成しません。アプリの履歴を再利用するには、許可された質問と回答のペアを `prior` として渡します。

アクションを持つエージェントにはストレージと契約バージョンを用意します。質問だけでも `agent.run` を呼ぶたびにスレッドが始まります。ターンの完了だけでは書き込みを確認できません。`result.actionStatus` を確認してください。

## thread

```ts
const thread = agent.thread()
await thread.run('A table for four?')
await thread.run('How about six?')
```

スレッドは既定で履歴をメモリに保持します。ストレージを使う場合は `agent.thread({ id })` で開き直せます。ストレージの範囲を認証済みの所有者と対象リソースに限定し、リクエストごとにコンテキストを再構築してください。[共有ストレージ](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance)を使えば、別のインスタンスでも保存済みの区切りから再開できます。実行中のモデル呼び出しを途中から再開することはできません。

## 承認と復旧

アクションでは、表示した提案に対する判断を `await thread.resume({ actionId, approved })` に渡します。応答が失われた場合は、再試行する前に `await thread.restore()` を使います。[モデルなしのエージェント](drafts.md#draft-a-change-in-an-existing-form)でも、名前を指定してアクションを提案し、そのスレッドを ID で開き直せます。

## handle

`return agent.handle(request, { context })` は Fetch リクエストを処理します。[HTTP](../guides/http.md) ではチャット、承認、復旧に 1 つの認証済み POST ルートを使います。

[TypeScript リファレンス](../api/@agent-inside.core.md#createagent) · [会話の制限](../../BUILD.md#paging-and-conversation-limits)
