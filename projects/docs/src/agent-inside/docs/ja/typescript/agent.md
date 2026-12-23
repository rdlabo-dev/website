---
title: "エージェント · TypeScript"
sourceRevision: ce339656d442783dde84ace43efa13cc62dac92999500fae147570ae92fd47bc
---

エージェントを使うと、モデルがツールを呼び出せます。ここではモデルが質問から人数を読み取り、`tables` が空き時間を返します。

## createAgent()

サーバーに `OPENAI_API_KEY` を設定します。この例を実行すると有料のリクエストが発生します。

```sh
npm install @agent-inside/core @ai-sdk/openai zod
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.status === 'completed') console.log(result.output)
```

`chat.mjs` として保存し、Node.js 24 で `node chat.mjs` を実行します。回答には 19:00 と 20:00 が含まれるはずです。

| オプション | 用途 |
| --- | --- |
| `model` | チャットに必要です。フォームはアクションを直接呼び出します。 |
| `tools` | 名前をキーとしてツールをまとめたオブジェクトです。このエージェントに必要な操作だけを渡します。 |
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

失敗する可能性のある呼び出しは `try/catch` で囲みます。スレッドの競合、予算の超過、ステップ数の上限到達、最終回答の不備で標準の `Error` が発生します。詳細は[ターンのログ](../guides/context.md#observing-calls)で確認します。アプリの例外は呼び出し元に伝わります。応答が失われた場合は、再び書き込む前にスレッドを復元します。

<a id="thread"></a>

## 追加の質問

読み取り専用のターンも含めて会話を保存するには `storage` を渡します。会話を始めるときは `threadId` を省略し、追加の質問には `threadId` に返された UUID を渡します。呼び出しごとにストレージの範囲を認証済みのユーザーとリソースに限定します。エージェントを安全に共有できるのは、ツールとコンテキストもその範囲を守る場合だけです。

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

読み取り専用の単発のターンでは `storage` を省略します。アプリで履歴を管理している場合は質問と回答の組を `prior` に渡します。これらの組は最初のターンだけで使われます。ストレージを使う場合、SDK は渡された組をスレッドにコピーせず、新しい質問と回答を保存します。`threadId` を指定した追加の質問では、スレッド自身の履歴を読み込むため `prior` は指定できません。

## 承認と復旧

実行時にツールを組み立て、レジストリにアクションが含まれる可能性がある場合は、`version` を設定し、範囲を限定したストレージを渡します。同じエージェントで判断の受け付けと提案の復元ができます。アクションのないワーカーは、ストレージを開く前に両方の操作を拒否します。

[アクション](approval.md#define-an-action)では、認可済みのコンテキストとストレージをリクエストごとに渡します。プレビュー全体を表示してから、本人が見た ID と明示的な判断を送ります。応答が失われた場合は `agent.restore` で最後に保存した状態を読み取ります。

```ts
const result = await agent.run(message, { context, storage })
if (result.status === 'pending') {
  const approved = await confirmInApp(result)
  const decision = approved ? { approve: result.actionId } : { reject: result.actionId }
  return agent.run({ ...decision, context, storage })
}
```

追加の質問には `agent.run(question, { threadId, context, storage })`、復旧には `agent.restore(threadId, { context, storage })` を使います。

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context, storage })` で Fetch リクエストを処理します。チャット、承認、復旧を [1 つの HTTP エンドポイント](../guides/http.md)で扱います。判断の処理と復旧ではモデルを呼び出しません。

[TypeScript リファレンス](../reference/@agent-inside.core.md#createagent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
