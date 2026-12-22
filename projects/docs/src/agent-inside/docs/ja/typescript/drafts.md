---
title: "承認の実装 · TypeScript"
sourceRevision: 6838647a6ba0717379bd2fb606b99f876b95dc70a67838d13748440a1cbaf9e4
---

アクションはチャットとフォームのどちらからでも始められます。どちらの場合も、アプリが何かを保存する前に利用者が提案を確認できます。

## アクションを定義する

ここでは `context` が認証済みの予約サービス（`Booking`）です。`quote(4)` は保存せずに変更内容を計算します。`revision` は非公開にし、利用者には概要と変更内容を表示します。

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
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute: ({ guests }, { context, revision, actionId }) =>
    context.change(guests, revision, actionId),
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

コミット時に `change` はアクセス権と承認済みリビジョンを確認し、アクション ID ごとに保存を最大 1 回に制限します。これらをアトミックに行います。復旧時に `receipt` は一致する処理記録を返します。書き込みが今後もコミットされない場合は `not_executed`、結果が不明な場合は `unknown` を返します。

## 質問から変更の確定まで

モデルは `previewInChat` で見積もりを依頼できます。変更を確認する本人だけに提案を表示する場合は `preview` を使います。スレッドごとに排他ロックをかけられる永続ストレージを使います。`withLock`、`load`、`save` を実装します。各保存処理は呼び出し元に戻る前にコミットしてください。

見積もりを表示します。利用者の次のメッセージを `guestMessage` として渡し、提案が返ったら確認画面に表示します。認可済みセッションにスレッド ID を保存し、開き直すときに最新のコンテキストを取得します。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What if I changed my booking to four?', { context })
// 見積もりを表示した後、利用者から次のメッセージが届いたときだけ実行する
const offer = await thread.run(guestMessage, { context })

// 開き直す際、保存済み ID の利用をホストがこの利用者に許可した後に実行する
const reopened = agent.thread({ id: thread.id })
let result = await reopened.restore({ context })

if (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await reopened.resume({ actionId: result.actionId, approved }, { context })
}
if (result.actionStatus === 'completed') await context.receipt(result.actionId)
```

判断を画面に表示されたアクション ID に結び付けます。条件が変わったら新しいプレビューを表示し、改めて判断を待ちます。応答が失われた場合は再試行を提案する前に元のスレッドを復元します。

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

[保存とコミットの保証](../concepts/approval.md#what-the-host-guarantees) · [復旧](../concepts/recovery.md)

[料金計算](../../test/booking.ts) · [SQLite ストレージ](../../test/worker.mjs) · [フォームの承認](../../test/direct.mjs) · [アプリでの操作フロー](../../test/app-journeys.mjs)
