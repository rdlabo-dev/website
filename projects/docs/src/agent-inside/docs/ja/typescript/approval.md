---
title: "TypeScript プレビューと承認"
sourceRevision: 5f65bee2682fae542463ae7d78dbb47d7f04f03934558499dd8792d2eda818c2
---

SDK に承認待ちで一時停止させ、提案を再確認させるにはスレッドを使います。チャット、MCP、`agent.run(proposal)` を使うフォームのいずれでもこのフローを利用できます。

アクションを直接呼び出すと、既定ではハンドラーが直ちに実行されます。[`preview: true`](#preview-and-save-on-one-endpoint) の場合はハッシュが一致すると新しい見積もりを取らずに実行します。確認と復旧はアプリが担当します。

[アクション ID と直接呼び出しのプレビュー](migration.md#changes-since-0.3.0)を使うには、`npm run setup` で [SDK をソースからビルド](../../CONTRIBUTING.md#build-and-check)します。

## アクションを定義する

この予約で受け付ける人数は 1〜4 人です。ここでは `context` が認証済みの予約サービス（`Booking`）です。`quote(4)` は変更を保存せずに試算します。`revision` は非公開にし、利用者には概要と変更内容を表示します。

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```ts
import { tool, type ToolContext } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    revision ??= context.approval?.revision
    actionId ??= context.approval?.actionId
    if (!revision || !actionId) throw new Error('Missing approval')
    return context.change(guests, revision, actionId)
  },
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

ツール ID `booking.update` は固定です。スレッド内の提案にはそれぞれ固有の `actionId` が割り当てられ、承認済みの `revision` が含まれます。直接保存する場合は、利用者、予約、入力に対応するアプリの承認記録から両方の値を読み込みます。

コミット時に `change` はアクセス権、人数、承認済みのリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。これらはすべてアトミックに行う必要があります。復旧時には `receipt` が一致する処理記録を返します。今後も書き込みがコミットされることがない場合は `not_executed`、結果が不確かな場合は `unknown` を返します。

## スレッドのストレージ

エージェントと MCP のアクションにはスレッドの永続ストレージが必要です。[直接呼び出し](#preview-and-save-on-one-endpoint)には不要です。ここで `db` はアプリのデータベースアダプターで、すでに認証済みの所有者と対象の予約に範囲が限定されています。この例のメソッドはスナップショットを JSON テキストとして保存します。

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

SDK は `save` に不透明な文字列を渡します。新規スレッドでは `undefined` を `load` から返します。すべてのワーカーにまたがる排他ロックをスレッドごとに保持します。アクションの実行前に保存する処理の引き受け記録も含め、各保存は呼び出し元に戻る前にコミットする必要があります。ロック期間全体を 1 つのトランザクションで囲むと、このコミットが遅れてしまいます。

## 質問から変更の確定まで

保存された契約を識別するために `version` を設定します。保存済みの操作の意味が変わるときは、この値を変更してください。

モデルは `previewInChat` で見積もりを依頼できます。変更を確認する本人だけに提案を表示する場合は `preview` を使います。

設定済みのモデルと認可済みの予約コンテキストを使います。見積もりを表示し、次のメッセージを待ちます。予約は 2 人のままです。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What would four guests cost?', { context })
```

利用者が変更を求めたときだけ、そのメッセージを同じスレッドに渡します。`confirmInApp` はアプリの UI です。毎回プレビュー全体を表示し、明示的な承認または拒否を待ちます。

```ts
let result = await thread.run('Change my booking to four.', { context })
while (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await thread.resume({ actionId: result.actionId, approved }, { context })
}
```

料金が変わると、次のプレビューには新しいアクション ID が付きます。前の判断を再利用しないでください。変更が保存されたことを確認できるのは `result.actionStatus === 'completed'` の場合だけです。

### 応答が失われた後にスレッドを開き直す

提案を表示する前に、認可済みのセッションに `thread.id` を保存します。切断後は利用者と予約を再確認し、最新のコンテキストを使います。再試行を検討する前に、保存済みのスレッドを復元します。

```ts
const reopened = agent.thread({ id: savedThreadId })
const pending = await reopened.restore({ context })
```

プレビューがまだ承認待ちの場合は、`reopened` と復元した結果で同じ判断ループを使います。`outcome_unknown` の場合は、別の変更を提案する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

## 既存のフォームで変更案を作成する

利用者はプレビューを依頼する前に提案された値を編集できます。ツールを持たないモデルがフォームを埋め、別のモデルなしのエージェントが編集後のアクションを提案します。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。それ以外は変換を伴わないフォーム用スキーマを使い、提案時に一度だけ変換します。

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// 確認時に編集済みのフォームの値を使う
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

返されたスレッドを開き直すと、提案を再開または復元できます。プレビュー全体を表示して明示的な判断を待ちます。

## 提案を編集して画面を更新する

提案を破棄して編集内容を確認するには、まず表示中のアクション ID を指定して拒否します。チャットでメッセージを送るだけでは提案は保留のままです。操作ごとに最新のコンテキストを使ってください。SDK は処理の開始時に編集済みの引数を取得します。

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // 新しいプレビューを表示し、改めて判断を待つ
  }
}
```

## 操作の通知をチャットと分ける

ターンには `finishReason`、書き込みには `actionStatus` を使います。レコードの再読み込みに失敗した場合は読み取りだけを再試行してください。

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## 1 つのエンドポイントでプレビューと保存を行う

この例では、直接呼び出し用に別のツールを定義します。

1〜4 人の予約で、料金の表示と変更の保存に同じエンドポイントを使います。サーバーでプレビューモードを設定します。クライアントから受け付けるのは人数と任意のハッシュだけです。認証済みの予約はアプリが提供します。

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

### プレビュー

`summary` と非公開の `revision` には空白以外の文字を含め、空でない `changes` オブジェクトとともに `quote` から返します。任意の `warnings` は文字列の配列です。シリアライズ後のプレビューは 16 KiB 以内に収めてください。

`await submit(booking, 4)` を呼び出します。`preview` の概要、変更内容、警告を表示します。返された `hash` は確認のために保持します。リビジョンは非公開のままです。

直接呼び出しのプレビューと、エージェントおよび MCP のアクションでは、スキーマによる変換で JSON と互換性のある単純な値を返します。

### 確認

SDK は入力の検証後、`hash` を計算するために JSON 配列 `[toolId, normalizedInput]` に SHA-256 を適用します。両方のリクエストで同じ SDK を使います。

| 利用者の判断 | サーバー側の呼び出し | 結果 |
| --- | --- | --- |
| 4 人で確定 | `await submit(booking, 4, hash)` | 再度見積もりを取らずに `save` を実行し、検証済みの結果を返します。 |
| 3 人に変更 | `await submit(booking, 3, hash)` | 新しいプレビューを表示し、改めて確認を求めます。 |
| キャンセル | 呼び出しなし | 予約は変わりません。 |

プレビューモードでは両方のコールバックに正規化済み JSON を渡します。キーには文字列を使い、順序が重要な場合は明示的に配列を使います。成功時の出力は `{preview, hash}` と区別できるようにしてください。

### バージョンの競合

リビジョンが変わり、何も書き込まなかった場合は `{"status":"version_conflict"}` を返します。呼び出し元には `{"status":"not_executed"}` が返ります。新しいプレビューを取得し、改めて確認を求めます。

直接呼び出しでは SDK が管理するリビジョンやアクション ID は渡されません。永続化した状態から復旧するには[スレッドでの承認](#define-an-action)を使います。

## 関連情報

[保存とコミットの保証](../guides/approval.md#what-the-host-guarantees) · [復旧](../guides/recovery.md)

[料金計算](../../test/booking.ts) · [SQLite ストレージ](../../test/worker.mjs) · [フォームの承認](../../test/direct.mjs) · [アプリでの操作フロー](../../test/app-journeys.mjs)
