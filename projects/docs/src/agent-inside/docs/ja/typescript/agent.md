---
title: "TypeScript エージェント"
sourceRevision: "c63e1af73ad7af83937c9cf552ce41c1e6bbbf1601f358c7b838f384657a6c24"
---

Agent Inside には [Agent Harness](../concepts/agent-loop.md) が組み込まれています。

ハーネスはリクエストを処理するモデルとツールを連携させます。「今夜 4 人で入れますか？」と聞かれた場合の流れを見てみましょう。

1. エージェントがユーザーのメッセージと利用できるツールの定義をモデルに送ります。
2. モデルが空席照会ツール `tables` を選び、引数 `{ guests: 4 }` を提案します。
3. エージェントは引数を検証し、提案された呼び出しが依頼と一致するか確認します。`tables` を実行して結果 `['19:00', '20:00']` をモデルに返します。
4. モデルはその結果を使い「19 時と 20 時に空席があります」と答えます。

モデルが別のツールを必要とすればエージェントがこの処理を繰り返します。次の処理をモデルに尋ね、選ばれたツールを実行するこの繰り返しをエージェントループと呼びます。

ループは Agent Inside が実行します。モデルと [`tables` ツール](README.md#define-a-tool)を `createAgent()` に渡します。

```ts id=agent-create-agent
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
})
```

<!-- text=agent-async -->
このガイドでは、`createAgent()` の設定、エージェントの実行、会話の継続方法を説明します。

## エージェントを設定する

<!-- text=agent-options -->
| プロパティ | 用途 | この例での使い方 |
| --- | --- | --- |
| `model` | ツールの呼び出しを提案し、結果から回答を作る | `openai()` が返すモデルを使う |
| `tools` | エージェントが呼び出せるツールを登録する | 空席照会のために `tables` を登録する |
| `limits` | 質問ごとの[ステップ数を制限](#limit-steps-per-question)する | 既定の 5 ステップを使う |
| `reviewer` | ユーザーの依頼と提案を照合するモデルを選ぶ | ここでは省略し、同じモデルで提案の生成とレビューを行う |
| `version` | 保存済みの操作を再開する際にツール契約が一致するかを確認する | 照会では省略し、[予約変更](approval.md#request-approval-in-chat)では指定する |
| `logger` | モデルとツールの呼び出しを記録する | 必要に応じて[ログを有効にする](#log-calls-and-token-usage) |

## エージェントを実行する

ユーザーがメッセージを送るたびに `agent.run()` を呼び出します。会話を続けるには前回の結果の `threadId` を渡します。

4 人の空席を確認した後で、友人が 2 人加わるとしましょう。

> ユーザー — 今夜 4 人で入れますか？
>
> エージェント — 19 時と 20 時に空席があります。
>
> ユーザー — 6 人ならどうですか？
>
> エージェント — 6 人なら 20 時にご案内できます。

このやり取りをコードで表すと次のようになります。

```ts id=agent-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

1 つの会話をスレッドと呼びます。最初の呼び出しでは `threadId` が `undefined` なので SDK がスレッドを作成します。2 回目には最初の応答の ID を使います。これでモデルは「6 人ならどうですか？」を今夜の空席についての質問と解釈できます。

`for` ループでユーザーのメッセージ送信を再現しています。チャットアプリではメッセージが届くたびにループ本体を実行します。

ターンはユーザーがメッセージを送ったときに始まり、エージェントが応答すると終わります。この会話は 1 スレッド、2 ターンです。各ターンで前述のエージェントループが動きます。

<!-- text=agent-run-options -->
| `agent.run()` に渡すプロパティ | 値 |
| --- | --- |
| `storage` | 両方の呼び出しで同じ会話ストレージを使う |
| `threadId` | 最初は `undefined`、以降は最初の応答のスレッド ID |

### エージェントループを追跡する

`agent.stream()` を呼び出すと質問がエージェントループで処理される様子を追跡できます。ストリームは進捗を伝え、モデルが書いている途中の下書きもユーザーに表示できます。

```diff id=agent-progress
- const reply = await agent.run(message, {
-   storage,
-   threadId,
- })
+ const streamed = agent.stream(message, { storage, threadId })
+ let draft = ''
+ for await (const event of streamed.stream) {
+   if (event.type === 'progress') {
+     console.log(message, event.stage, event.description ?? '')
+     continue
+   }
+   draft = event.type === 'reset' ? '' : draft + event.text
+   console.log(draft)
+ }
+ const reply = await streamed.result
```

`text` の断片を順に下書きに追加します。モデルが前置きを書いた後でツールを呼び出すと、`reset` で下書きが消去されます。ターン完了時に最終結果に置き換えます。失敗した場合は下書きを破棄します。

「6 人ならどうですか？」に対し、`tables` を 1 回呼び出すと次の順に処理が進みます。

| 段階 | エージェントの動作 |
| --- | --- |
| `generate` | 質問と利用できるツールをモデルに送り、次の処理を尋ねる |
| `tool` | 選んだツールの呼び出しをストリーミングまたは組み立てる |
| `review` | 提案された操作とユーザーの依頼が一致するか確認する |
| `read` | `tables` で空席を確認する |
| `generate` | 結果をモデルに送り、回答を求める |

最初の `generate` 段階でモデルは `tables` に `{ guests: 6 }` を渡すことを提案します。2 回目は `['20:00']` を応答に変換します。

<!-- text=agent-stream-close -->
ストリームの完了前にイベントの読み取りをやめる場合は `await streamed.close()` を呼びます。ターンをキャンセルして後処理の完了を待ちます。`for await` を途中で抜けた場合も TypeScript のストリームイテレーターが閉じます。

### 会話を取得する

チャットを開き直したら `agent.restore()` で[チャット履歴](../reference/typescript-storage.md#what-restore-returns)を取得します。

```ts id=agent-restore
if (threadId) {
  const { history } = await agent.restore(threadId, { storage })
  for (const message of history) {
    const speaker = message.role === 'user' ? 'User' : 'Agent'
    console.log(speaker, message.content)
  }
}
```

`history` フィールドには質問と回答が時系列で入っています。`role` で発言者の吹き出しを選び、`content` を本文として使います。

`agent.restore()` メソッドはモデルもツールも呼び出しません。表示時刻は質問時点での空席状況を示します。

会話を続けるには同じストレージとスレッド ID を `agent.run()` に渡します。履歴は自動的に読み込まれます。

### モデルにツールを選ばせる

同じチャットで「予約 B42 は何人ですか？」にも答えられるようにします。ログイン中のユーザー自身の予約を調べる `getBooking` を定義します。この例ではユーザー U1 が B42 で 2 人分の席を予約済みです。

モデルは質問から予約 ID を抽出します。アプリは認証済みユーザーの ID と権限を `context` 経由でツールに渡します。

```ts id=agent-get-booking
import type { ToolContext } from '@agent-inside/core'

type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = { userId: 'U1', permission: 'readonly' }

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

`tables` と `getBooking` を登録してから予約人数を尋ねます。

```ts id=agent-booking-agent
const bookingAgent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables, getBooking },
})

const bookingReply = await bookingAgent.run('How many guests are on booking B42?', { context, storage })
if (bookingReply.status === 'completed') {
  console.log(bookingReply.output)
}
```

エージェントは「予約 B42 は 2 人です」と答えます。同じエージェントで先ほどの空席の質問も試してください。モデルは質問に応じて異なる呼び出しを提案します。

| ユーザーの質問 | 提案されたツール | 引数 |
| --- | --- | --- |
| 今夜 4 人で入れますか？ | `tables` | `{ guests: 4 }` |
| 6 人ならどうですか？ | `tables` | `{ guests: 6 }` |
| 予約 B42 は何人ですか？ | `getBooking` | `{ bookingId: 'B42' }` |

アプリで質問ごとに内容を解析し、関数に振り分ける必要はありません。

## エージェントを拡張する

予約画面でユーザーが 4 人を選んだとします。ツールは常に 4 人として処理すべきでしょうか。それともモデルがその選択を踏まえて質問を解釈すべきでしょうか。

<!-- text=agent-hints -->
| プロパティ | 用途 | 予約画面での例 |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | アプリが決めた値をツールに渡す | 必ず 4 人で空席を確認する |
| `instructions` | 判断方法をモデルに指示する | 人数を変更するときは選択中の人数を基準にする |
| [`timeZone`](../reference/context.md#local-time) | 現地の日付、時刻、曜日をモデルに伝える | 店舗のタイムゾーンで「明日」を解釈する |
| `ephemeral` | この質問に必要な情報をモデルに渡す | 「あと 2 人加わったら？」を現在選択中の 4 人を基準に解釈する |

### モデルに指示する

`instructions` でモデルが従うルールを指定します。たとえば人数が不明な場合の対応を指示します。

```ts id=agent-instructions
const instructions = [
  'Use the party size selected on the booking screen as the starting point for changes.',
  'If the party size is unclear, ask the user.',
].join('\n')

const answer = await agent.run('What time can you seat us tonight?', {
  storage,
  instructions,
})
if (answer.status === 'completed') {
  console.log(answer.output)
}
```

> 何名様ですか？

質問に人数がなく、モデルには画面上の選択も見えていないため、人数を尋ねます。

### アプリの情報をモデルに渡す

ユーザーが 4 人を選び「あと 2 人加わったら今夜何時に入れますか？」と尋ねます。モデルが人数を計算できるよう、現在の選択を `ephemeral` に渡します。

```ts id=agent-ephemeral
const selected = await agent.run('What time can you seat us tonight if two more join us?', {
  storage,
  instructions,
  ephemeral: { guests: 4 },
})
if (selected.status === 'completed') {
  console.log(selected.output)
}
```

> 6 人なら 20 時にご案内できます。

モデルは選択中の 4 人に 2 人を加え、`tables` を `{ guests: 6 }` で呼び出すよう提案します。予約画面には引き続き 4 人と表示されます。

常に画面で確定した人数で照会する必要があれば、その人数を `context` に含めてツール内で読み取ります。

SDK は `context` をモデルに直接送りません。アプリが決める値には `context`、このターンでモデルが解釈する情報には `ephemeral` を使います。次の質問でも必要なら現在の選択を再送します。

### 画像と PDF を添付する

写真とレストランのメニューを比較して料理名を調べます。`files` に写真とメニューの PDF をまとめ、`agent.run()` の呼び出し時に渡します。

ファイルの種類とサイズはアプリで検証します。モデルとレビュアーが両方とも[その形式に対応している](../reference/typescript-inputs.md#check-file-support-before-sending)ことを確認してください。

<!-- text=agent-attachment-data -->
この例の `photoBytes` は JPEG データを含む `Uint8Array` で、`menuPdf` はメニューを含む `File` です。

```ts id=agent-attachments
const photo = { mediaType: 'image/jpeg', data: photoBytes }
const files = [photo, menuPdf]
const match = await agent.run('Which menu item matches the photo?', {
  storage,
  files,
})
if (match.status === 'completed') {
  console.log(match.output)
}
```

> 写真の料理はメニューのマルゲリータピザと一致します。

スレッドは添付ファイルを保存しません。写真についてもう一度質問するには、次の質問に再度添付します。

### 型付きの応答を取得する

料理名を選択欄に入力するため、`output` でスキーマを指定します。結果から名前を直接読み取れるようになります。一致しない場合は `dishName` が `null` になるように先ほどの呼び出しを変更します。

```ts id=agent-structured-output
const dish = await agent.run('Which menu item matches the photo? Return null for the name if none match.', {
  storage,
  files,
  output: z.strictObject({ dishName: z.string().nullable() }),
})
if (dish.status === 'completed') {
  console.log(dish.output.dishName ?? 'No match')
}
```

一致すれば、たとえば `Margherita` が表示されます。添付ファイルのないテキストだけの質問にも `output` を使えます。

## タスクに合うモデルを選ぶ

以下の設定は任意です。ガイド冒頭の空席照会エージェントから始めます。`model` でプロバイダーを切り替え、`reviewer` で別のモデルに提案をレビューさせます。

### プロバイダーを切り替える

`tables` の登録を維持したままモデルを変更します。Google を使うには `@ai-sdk/google` をインストールし、環境変数 `GOOGLE_GENERATIVE_AI_API_KEY` を設定します。

```ts id=agent-provider
import { google } from '@ai-sdk/google'

const gemini = google('gemini-2.5-flash')
const alternate = createAgent({ model: gemini, tools: { tables } })
```

### 難易度に応じて質問を振り分ける

空席の確認に比べ、予定や予算に合わせて夕食を手配するには多くの計画が必要です。質問ごとにエージェントがモデルを選べるよう、`model` に 3 段階のモデルを設定します。これをルーティングと呼びます。[先ほどの例の両方のツール](#let-the-model-choose-between-tools)を登録します。

```ts id=agent-routing
const routed = createAgent({
  model: {
    routine: openai('gpt-4.1-nano'),
    reasoning: openai('gpt-4.1-mini'),
    advanced: openai('gpt-4.1'),
  },
  tools: { tables, getBooking },
})

await routed.run('When can you seat us tonight if two more join booking B42?', { context, storage })
```

`routine` モデル（ここでは `gpt-4.1-nano`）が質問ごとの難易度を分類します。分類時に参照するのは現在の質問だけです。会話履歴、添付ファイル、ツール定義は使いません。

| レベル | 典型的なタスク | 質問例 |
| --- | --- | --- |
| `routine` | 1 つの事実を調べる | 今夜 4 人で入れますか？ |
| `reasoning` | 結果を比較する、または最初の結果を次の照会に使う | 予約 B42 に 2 人加わったら今夜何時に入れますか？ |
| `advanced` | 複数の制約を考慮して計画する | 予算内で全員の好みを考慮して 3 日分の夕食を計画してください。 |

分類器が 2 番目の質問を `reasoning` に割り当てたとします。

1. `gpt-4.1-mini` が `getBooking` を提案し、エージェントは予約 B42 の人数を照会します。
2. B42 が 2 人だとわかると、同じモデルが `tables` を `{ guests: 4 }` で呼び出すよう提案します。
3. モデルは結果を使い「4 人なら 19 時か 20 時にご案内できます」と答えます。

提案に修正が必要な場合、同じターン内でエージェントが上位のモデルに切り替えることがあります。詳しいルールは[モデルの選択](../reference/typescript-models.md#how-the-sdk-selects-a-model)を参照してください。

同じスレッド内でも、新しい質問ごとにエージェントが分類します。追加のモデル呼び出しも[トークン予算](#set-a-token-budget)に含まれます。

### レビュアーを選ぶ

ルーティングで回答用のモデルが切り替わっても、レビュアーは変わりません。ここでは `routine` モデルの `gpt-4.1-nano` が提案をレビューします。この選択を上書きするには `reviewer` を `createAgent()` に設定します。

<!-- text=agent-review -->
ユーザーが 4 人と指定したのにモデルが 6 人と提案した場合、レビュアーは実行前にその呼び出しを却下できます。先ほどの Google のモデル `gemini` を使って OpenAI の提案をレビューします。

```ts id=agent-reviewer
const reviewed = createAgent({
  model: openai('gpt-4.1'),
  reviewer: gemini,
  tools: { tables },
})
```

[プロバイダー、ルーティング、レビュー](../reference/typescript-models.md)

## エージェントの実行を管理する

空席照会 1 回でも、ツールの選択、提案のレビュー、回答の生成にそれぞれモデルを呼び出すことがあります。まず 1 つの質問に使うトークン数を測ります。

### 呼び出しとトークン使用量を記録する

`agent.run()` の実行後、またはストリームの結果を待ってから `result.usage` を読み取ります。`requests` はルーティング、圧縮、レビュー、再試行を含む、このターンのモデル呼び出し回数です。たとえば、検索の後にレビューと再生成が続く場合は 3 回です。ツールの実行自体は回数に含みません。

`usage.inputTokens`、`usage.outputTokens`、`usage.totalTokens` は個別に確認します。値が欠けているか無効な場合、そのターンの該当フィールドは `undefined` になります。合計だけを返すプロバイダーもあります。`restore` などモデルにリクエストしない呼び出しでは、各値は 0 です。保存済みスレッド、HTTP 応答、Server-Sent Events、MCP 応答に使用量は含まれません。

<!-- text=agent-logging -->
`console` を `logger` として `createAgent()` に渡すとモデルとツールの呼び出しをログに記録できます。

```ts id=agent-logger
const traced = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  logger: console,
})
await traced.run('Can you seat four tonight?', { storage })
```

<!-- text=agent-log-record -->
最初の生成に 320 トークン、レビューと 2 回目の生成を含むターン全体に 790 トークンを使ったとします。ログで次の値を確認してください。

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":790}]
```

`tokens` フィールドはモデル呼び出し 1 回分、`totalTokens` フィールドはターン全体のトークン数です。

### 質問ごとのステップ数を制限する

既定では、エージェントは質問ごとに最大 5 ステップを使えます。各ステップでモデルは回答するか、ツールを 1 つ選びます。[複数ページの読み取り](../reference/context.md#pagination)が頻繁に必要なら、エージェントの作成時に `limits.maxSteps` を 1 から 255 までの整数に設定します。

```ts id=agent-step-limit
const search = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  limits: { maxSteps: 10 },
})
```

`run()`、`stream()`、`handle()` のいずれでも、質問ごとにステップ数はリセットされます。修正には追加で 1 ステップを使います。レビュー、ツールの実行、モデルのルーティング、履歴の圧縮、承認の判断ではステップを消費しません。

最後のステップで検索が完了した場合、同じターンですでに結果が出た検索を繰り返した場合、またはツールの使用提案をレビュアーが却下した場合、モデルはツールなしで回答するためにもう一度呼び出されます。情報が足りない理由を説明したり、ユーザーに確認したりできます。上限が 1 でも、空席検索とそのレビュー、回答でモデルを 3 回呼び出します。直接回答する場合や変更を提案する場合、追加の生成は不要です。

さらにステップが必要な場合、SDK は `reason` が `max_steps` の `AgentError` を送出します。最終回答も含め、すべてのリクエストにトークン予算が適用されます。

### トークン予算を設定する

1 つの質問に 4,000 トークンの予算を設定するには、`tokenBudget` を `agent.run()` の呼び出し時に指定します。

```ts id=agent-token-budget
const limited = await agent.run('Can you seat four tonight?', {
  storage,
  tokenBudget: 4000,
})
```

SDK はモデルを呼び出す前に毎回使用量を確認します。3,900 トークン使用済みで次の呼び出しが 200 トークンなら、合計は 4,100 です。さらに呼び出しが必要になると SDK はターンを停止し、`AgentError` を送出します。`reason` は `limit`、`limitReason` は `token_budget` になります。

### タイムアウトを設定する

15 秒以内にエージェントが応答しなければ照会を中止し、ユーザーに知らせます。

```ts id=agent-timeout
const timeout = AbortSignal.timeout(15_000)
try {
  const reply = await agent.run('Can you seat four tonight?', { storage, signal: timeout })
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (error !== timeout.reason) {
    throw error
  }
  console.warn('The request timed out.')
}
```

<!-- text=agent-timeout -->
`AbortSignal.timeout()` にはミリ秒を指定します。ツールが外部 API を呼ぶ場合は、`signal` をツールの `execute` で受け取って `fetch()` に渡し、リクエストも停止できるようにします。

### リクエストをキャンセルする

回答を待つ間にユーザーが空席照会をキャンセルできるようにします。

```ts id=agent-cancel
const controller = new AbortController()
const pending = agent.run('Can you seat four tonight?', {
  storage,
  signal: controller.signal,
})

// ユーザーがキャンセルしたとき
controller.abort()

try {
  const reply = await pending
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error !== controller.signal.reason) {
    throw error
  }
  console.log('Availability check canceled.')
}
```

<!-- text=agent-cancel -->
`controller.abort()` を呼ぶと `signal` を通じてエージェントに通知されます。`await pending` はキャンセルの理由をスローします。

予約変更など、すでに始まった書き込みは完了する場合があります。再試行前に[元の操作を確認](approval.md#recover-when-no-response-arrives-after-approval)してください。

[ブラウザーにキャンセルボタンを追加する](../examples/http.md#add-a-cancel-button)

### ターンが停止した場合の処理

最初の照会が失敗すると、モデルには「6 人ならどうですか？」を解釈する情報が足りない可能性があります。`for` ループを[エージェントを実行する](#run-the-agent)の例から変更し、次の質問を送る前にターンの停止理由を確認します。

```ts id=agent-errors
import { AgentError } from '@agent-inside/core'

for (const message of messages) {
  try {
    const reply = await agent.run(message, { storage, threadId })
    threadId = reply.threadId

    if (reply.status === 'completed') {
      console.log(reply.output)
    }
  } catch (error) {
    if (!(error instanceof AgentError)) {
      throw error
    }

    if (error.reason === 'thread_conflict' && threadId) {
      const saved = await agent.restore(threadId, { storage })
      console.log(saved.history)
    } else if (error.reason === 'limit') {
      console.warn(error.limitReason)
    } else {
      throw error
    }
    break
  }
}
```

| `reason`（`AgentError` のフィールド） | アプリでの対応 |
| --- | --- |
| `thread_conflict` | 最新の履歴を表示します。取得できない場合はユーザーのアクセス権とスレッド ID を確認します。 |
| `limit` | `limitReason` が `request_size` なら入力を短くします。`token_budget` なら予算を変更する前に使用量を確認します。 |

どちらの場合も同じ質問の自動再送は避けてください。

## まとめ

会話履歴を使って「6 人ならどうですか？」に答えられるようになりました。画面で 4 人を選択しているときに「あと 2 人加わったら？」と聞いても同じ 6 人分を照会します。どちらも `tables` の変更は不要です。

ツールを変えずに、質問の難易度に応じた振り分けや実行時間とトークン使用量の管理もできます。

サーバーを再起動しても会話を続けるには[ストレージ](storage.md)を参照してください。
