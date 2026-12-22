---
title: "エージェント · TypeScript"
sourceRevision: a038f392327cee1c906ab9d78a65e2ce5d35f3a4a686b0c8873745621d9d7401
---

エージェントを使うと、モデルがツールを呼び出せます。ここではモデルが質問から人数を読み取り、`tables` が空き時間を返します。

## createAgent()

サーバーに `OPENAI_API_KEY` を設定します。この例を実行すると有料のリクエストが発生します。

```sh
npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4 zod@^4.5.4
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
if (result.finishReason === 'completed') console.log(result.text)
```

`chat.mjs` として保存し、Node.js 24 で `node chat.mjs` を実行します。回答には 19:00 と 20:00 が含まれるはずです。

| オプション | 用途 |
| --- | --- |
| `model` | ツール呼び出しに対応したモデルを使います。フォームからの提案や復旧では省略します。 |
| `tools` | ツールを名前でまとめたオブジェクトです。このエージェントに必要な操作だけを渡します。 |
| `reviewer` | 既定ではチャットのモデルが呼び出しをレビューします。[別のモデルを選ぶ](models.md#choose-a-separate-reviewer)。 |
| `storage` | リクエストをまたいで会話を開き直します。アクションには永続ストレージが必要です。 |
| `version` | 保存済みの契約を識別します。アクションでは必須です。 |

<a id="async-run"></a>

## async agent.run()

1 ターン実行します。回答を使う前に `result.finishReason` を確認します。

| 値 | 対応 |
| --- | --- |
| `completed` | `text` または型付きの `output` を読み取ります。書き込みでは `result.actionStatus` を確認します。 |
| `interrupted` | プレビューを表示し、判断を待ちます。 |
| `outcome_unknown` または `thread_conflict` | 再試行する前に保存済みの状態を確認します。 |
| `limit`、`max_steps`、`error` | タスクが成功したと決めつけず、停止に対処します。 |

アクションが拒否されても、ターンは正常に終了することがあります。書き込みの完了を確認できるのは `actionStatus` が `completed` のときだけです。

<a id="thread"></a>

## agent.thread()

`agent.thread()` で会話を始めます。モデルのないエージェントは保存済みの会話を開き直すことだけができます。

### async thread.run()

追加の質問には同じスレッドを使います。

```ts
const thread = agent.thread()
await thread.run('Which times are available for four tonight?')
const followUp = await thread.run('What about six?')
```

最初の回答には 19:00 と 20:00 が含まれるはずです。6 人で利用できるのは 20:00 だけです。

### スレッドはいつ保存されるか

| 呼び出し | 保持期間 |
| --- | --- |
| 読み取りのみの `agent.run` | ストレージを設定してもスレッドはありません。アプリで履歴を管理する場合は質問と回答のペアを `prior` として渡します。`prior` を `thread.run` に渡すと `thread_conflict` が返ります。 |
| `thread.run` | 既定ではメモリに保持します。後で会話を開き直すにはストレージを設定します。 |
| アクションを利用できる `agent.run` | 質問だけでも呼び出すたびに新しいスレッドが作成されます。 |

`agent.thread({ id })` で開き直します。ストレージの範囲を認証済みの所有者と対象リソースに限定してください。リクエストごとに許可されたツールとコンテキストを再構築します。中断したモデル呼び出しは途中から再開できません。

## 承認と復旧

これらのメソッドは[アクション](approval.md#define-an-action)を持つスレッドでのみ使えます。ここでは `context` がアクセスを許可された予約を識別します。

### async thread.resume()

利用者の判断を、本人に表示した提案のアクション ID と一緒に送信します。

```ts
const result = await thread.resume({ actionId, approved }, { context })
```

### async thread.restore()

応答が失われた場合は、変更を再試行する前に最後に保存した状態を確認してください。

```ts
const result = await thread.restore({ context })
```

結果が不明な場合は[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context })` で Fetch リクエストを処理します。チャット、承認、復旧に 1 つの [HTTP エンドポイント](../guides/http.md)を使います。モデルがなくても保存済みのアクションは再開または復元できます。質問には `thread_conflict` が返ります（JSON では HTTP 409）。

[TypeScript リファレンス](../reference/@agent-inside.core.md#createagent) · [コンテキストと履歴](../guides/context.md) · [ファイルと型付き応答](inputs.md)
