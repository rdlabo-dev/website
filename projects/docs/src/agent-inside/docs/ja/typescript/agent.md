---
title: "エージェント · TypeScript"
sourceRevision: 021fc13b80b83b558003188936b3b63b5cda0cdaaa88c811b9ab1b514c1e16f5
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

回答には 19:00 と 20:00 が含まれるはずです。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `model` | [チャットモデル](models.md) | はい | — | 応答を生成するか、ツールの呼び出しを提案します。 |
| `tools` | ツール名をキーとするマップ | いいえ | 空 | このエージェントに必要な操作だけを登録します。 |
| `reviewer` | [レビュアー](models.md#choose-a-separate-reviewer) | いいえ | モデルのレビュアーまたはモデル自身 | 呼び出し案をレビューします。 |
| `version` | string | アクションがある場合 | なし | 保存した契約を識別します。 |
| `logger` | [ロガー](../guides/context.md#observing-calls) | いいえ | なし | 診断情報を記録します。 |

<a id="async-run"></a>

## async agent.run()

質問と、必要に応じてオプションのオブジェクトを渡します。モデルに何が見えるかは[コンテキストと履歴](../guides/context.md)を参照してください。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `question` | string | 質問のターン | — | ユーザーのメッセージ。 |
| `context` | アプリが定義 | ツールが必要とする場合 | なし | 現在の権限とサービスを渡します。 |
| `storage` | [スレッドのストレージ](approval.md#thread-storage) | アクションまたは保存するスレッド | なし | 現在の呼び出し元に紐付けてターンを保存します。 |
| `threadId` | UUID 文字列 | 追加の質問 | ストレージがあれば新規スレッド | 保存済みの会話を続けます。 |
| `prior` | 文字列のペア | いいえ | 空 | 最初のターンに質問と応答の組を渡します。 |
| `instructions` | string | いいえ | なし | このターンで使う、信頼できるアプリからの指示。 |
| `ephemeral` | JSON オブジェクト | いいえ | なし | このターンでモデルに見せる情報。 |
| `files` | [添付ファイル](inputs.md#files) | いいえ | 空 | ファイルを順番に送ります。 |
| `output` | オブジェクトスキーマ | いいえ | テキスト | [型付きの応答](inputs.md#output)を求めます。 |
| `onProgress` | コールバック | いいえ | なし | `generate`、`review`、`read` のいずれかを受け取ります。 |
| `tokenBudget` | 整数 | いいえ | 予算の指定なし | 生成とレビューのトークン数を制限します。 |
| `preview` | Boolean | いいえ | `true` | 人による承認を求めます。変更できるのはホストだけです。 |
| `approvalTimeoutMs` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値。 |
| `signal` | AbortSignal | いいえ | なし | キャンセルを要求します。 |

### 判断を送信する

質問は省略します。以下のフィールドと、同じ範囲に限定した `storage`、最新の `context`、必要に応じて `signal` だけを渡します。[承認と復旧](#approval-and-recovery)を参照してください。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `actionId` | string | はい | — | 表示中の提案の ID を使います。 |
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
| `threadId` | string | 保存用のスレッド ID が返された場合。 |
| `output` | テキストまたは型付きの回答 | `completed` では回答、`executed`、`rejected`、`not_executed` では処理記録のテキストが返ります。 |
| `actionId` | string | 承認待ちの提案または処理記録。 |
| `toolId` | string | 承認待ちの提案のみ。アクション定義を識別します。 |
| `summary` | string | 承認待ちの提案のみ。 |
| `changes` | オブジェクト | 承認待ちの提案のみ。 |
| `warnings` | 文字列のリスト | 承認待ちの提案に任意で含まれます。 |
| `expiresAt` | 整数 | 承認待ちの提案のみ。ミリ秒単位の Unix 時刻。 |

`@agent-inside/core` の `AgentError` を捕捉し、`reason` と `limitReason` を確認します。アプリの例外は別に伝わります。書き込みを再試行する前に[復旧手順を選びます](../guides/recovery.md#stopped-turns)。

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

[予約アクションを設定したエージェント](approval.md#request-approval-from-chat)を使います。認証済みの利用者の `context` と、範囲を限定した `storage` はアプリが渡します。

```ts
const initial = await agent.run('Change my booking to four.', { context, storage })
```

`initial.status` が `pending` なら、アプリは利用者の判断を求めます。対象、変更内容、警告、有効期限を表示し、復旧に備えてスレッド ID とアクション ID を保存します。利用者が**承認**または**拒否**を選ぶまで待ちます。ダイアログを閉じると提案は承認待ちのままです。

利用者が選択したら、同じ予約へのアクセス権を再取得し、`agent.run({ actionId, action, context, storage })` で[判断を送信します](approval.md#confirm-or-decline)。条件が変わった場合は新しい提案を表示して改めて判断を待ちます。書き込みを確認できるのは `executed` の場合だけです。

追加の質問には `agent.run(question, { threadId, context, storage })`、復旧には `agent.restore(threadId, { context, storage })` を使います。

復元に使うのはスレッド ID、`context`、`storage` だけです。現在の提案、処理記録、結果が不明であることを示す値のいずれかが返ります。操作がない場合は `null` が返ります。

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

チャット、承認、復旧を [1 つの HTTP エンドポイント](../guides/http.md)で扱います。判断の処理と復旧ではモデルを呼び出しません。

`return agent.handle(request, { context, storage })` は Fetch の `request` を受け取り、`Promise<Response>` を返します。

ホストのオプションは `context`、`storage`、`instructions`、`ephemeral`、`tokenBudget`、`preview`、`approvalTimeoutMs` で、[既定値は質問時と同じ](#async-run)です。

[TypeScript リファレンス](../reference/@agent-inside.core.md#createagent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
