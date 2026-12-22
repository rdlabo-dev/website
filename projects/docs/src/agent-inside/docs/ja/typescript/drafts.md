---
title: "変更のプレビュー、承認、復旧"
sourceRevision: 25ca4de9876bba5c589051eb77c080aaab4efd82a7c429721e41938086615443
---

[編集可能なフォーム](#draft-a-change-in-an-existing-form)または[チャットでの依頼](#from-a-question-to-a-confirmed-change)から始めます。どちらも[アクセス範囲を限定したストレージと処理記録を保存するサービス](../concepts/approval.md#what-the-host-guarantees)が必要です。以下は非同期ハンドラーからの抜粋です。フォーム、認証済みコンテキスト、ストレージはアプリで用意します。

## 既存のフォームで変更案を作成する

2 人で予約した利用者が 2 席の追加を依頼します。表示中の人数をモデルに渡し、応答にはアクションの入力スキーマを再利用します。下書き用のエージェントにはツールがありません。別に用意するフォームハンドラーにはモデルがないため、編集内容の保存で再生成が起きることはありません。検証済みの 4 人という下書きをフォームに表示します。利用者は 3 人に修正し、**確認**を選びます。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。参加人数に主催者を足すなど、スキーマが入力を変換する場合は、下書き用に変換を伴わない別のフォームスキーマを使います。変換は編集後の入力を提案するときに一度だけ行います。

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

名前を指定してアクションを実行すると新しいスレッドが始まります。返されたスレッド ID で開き直すと、提案を復元または再開できます。3 人分のプレビューと新しい料金を表示します。承認中にモデルは動作しません。そのプレビューに対して明示的な判断が下された後にだけ再開してください。

[フォームの例](../../test/direct.mjs)を `./check.sh` で実行します。提案を復元し、承認によって 3 人という変更が一度だけ書き込まれることを確認します。

## 提案を編集して画面を更新する

ストレージからの読み込み中もフォームを編集可能にしておけます。直接呼び出したアクションの引数は、SDK が呼び出しの処理を始めた時点で確定します。操作ごとに最新の認可済みコンテキストを使います。

利用者が現在の提案を破棄して編集することを明示的に選んだ場合は、まずその提案を拒否します。新しいチャットメッセージだけでは意図を特定できません。利用者が判断するまで元の提案は保留にします。

**破棄して編集内容を確認**では、元の提案 ID を使います。モデルのないスレッドは `resume` と `restore` に対応します。拒否が成功してから、エージェント経由で編集後の値を送信します。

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

まず見積もりを表示します。利用者が実際に返した回答を `guestMessage` として渡します。本人に代わって同意を生成してはいけません。認可済みセッションにスレッド ID を保存します。再起動後に開き直すには、保存した ID と新しい `context` を使います。`model`、`storage`、確認画面はアプリが用意します。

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
