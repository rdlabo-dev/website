---
title: "承認と復旧"
sourceRevision: 05e2392f17f7b72cf8fa829b55e33e4a36b7839ceb623603c55693b2f980dd5c
---

[編集可能なフォーム](#draft-a-change-in-an-existing-form)と[チャットでの依頼](#from-a-question-to-a-confirmed-change)には、どちらも[アクセス範囲を限定したストレージと処理記録を保存するサービス](../concepts/approval.md#what-the-host-guarantees)が必要です。以下は非同期ハンドラーからの抜粋です。フォーム、認証済みコンテキスト、ストレージはアプリで用意します。

## 既存のフォームで変更案を作成する

ツールへのアクセス権を持たない下書き用のエージェントが、編集可能なフォームに値を入力します。利用者が値を編集したら、モデルを使わない別のエージェントが、編集後の値を承認用に提案します。アクションの入力スキーマは、検証でその値が変わらない場合にだけ再利用します。それ以外は変換を伴わないフォーム用スキーマを使い、変更を提案するときに一度だけ変換します。

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// 確認時に編集済みのフォームの値を使う
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

返されたスレッドを開き直すと、提案を再開または復元できます。プレビュー全体を表示して明示的な判断を待ちます。

[フォームの例](../../test/direct.mjs)を `npm test` で実行します。編集済みの提案を復元し、承認によって変更が一度だけ書き込まれることを確認します。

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

## 質問から変更の確定まで

確認だけに使う場合は `preview`、読み取り専用の見積もりをモデルに見せてよい場合は `previewInChat` を選びます。どちらも非公開の `revision` を返し、コミット時にサービスが検証します。

見積もりを表示し、利用者が実際に返した回答を `guestMessage` として渡します。認可済みセッションにスレッド ID を保存し、開き直す際に `context` を再構築します。`model`、`storage`、確認画面はアプリが用意します。

ストレージは `withLock`、`load`、`save` を実装します。保存処理は呼び出し元に戻る前に必ずコミットしてください。

[予約ツール](../../test/booking.ts) · [SQLite ホスト](../../test/worker.mjs)

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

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

応答が失われた場合は、再試行前に[元のスレッドを復元](../concepts/recovery.md)します。条件が変わった場合は新しい提案を表示して改めて判断を待ちます。必ず提案と一緒に表示したアクション ID を使ってください。

## 操作の通知をチャットと分ける

ターンには `finishReason`、書き込みには `actionStatus` を使います。成功を表示する前に[結果を確認](../concepts/recovery.md)します。レコードの再読み込みに失敗した場合は、読み取りだけを再試行してください。

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await bookingTools.booking({}, { context })
  renderBooking(current)
}
```

架空のレコードを使った完全な例は[アプリでの操作フロー](../../test/app-journeys.mjs)を参照してください。
