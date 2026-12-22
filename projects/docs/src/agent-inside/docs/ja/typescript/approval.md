---
title: "承認の実装 · TypeScript"
sourceRevision: fe1786671a4a9670184e673f77c5a1f6bc865fdbbc5ef20300949c888ed6870f
---

アクションはチャットとフォームのどちらからでも始められます。どちらの場合も、アプリが何かを保存する前に利用者が提案を確認できます。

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

フォーム、チャット、MCP で同じツールを使います。直接保存する場合、認証済みのサービスは `context.approval` に承認済みの `revision` と、その送信に対する固定の `actionId` を設定します。どちらもアプリ自身の承認記録から読み取ってください。入力のハッシュから導出してはいけません。エージェントと MCP の呼び出しでは、管理された承認フローを通じて両方の値が渡されます。

コミット時に `change` はアクセス権、人数、承認済みのリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。これらはすべてアトミックに行う必要があります。復旧時には `receipt` が一致する処理記録を返します。今後も書き込みがコミットされることがない場合は `not_executed`、結果が不確かな場合は `unknown` を返します。

## スレッドのストレージ

エージェントと MCP のアクションにはスレッドの永続ストレージが必要です。[直接呼び出し](README.md#preview-and-save-on-one-endpoint)には不要です。ここで `db` はアプリのデータベースアダプターで、すでに認証済みの所有者と対象の予約に範囲が限定されています。この例のメソッドはスナップショットを JSON テキストとして保存します。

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

## 関連情報

[保存とコミットの保証](../guides/approval.md#what-the-host-guarantees) · [復旧](../guides/recovery.md)

[料金計算](../../test/booking.ts) · [SQLite ストレージ](../../test/worker.mjs) · [フォームの承認](../../test/direct.mjs) · [アプリでの操作フロー](../../test/app-journeys.mjs)
