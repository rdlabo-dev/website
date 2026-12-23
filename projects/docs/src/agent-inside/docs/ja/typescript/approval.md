---
title: "TypeScript プレビューと承認"
sourceRevision: 41c26a61889ef64f6c2281595457984d780ec4f3888c6916db2fc5f81afeae92
---

SDK が承認待ちで一時停止し、提案を再確認するようにするにはスレッドを使います。フォームからはチャットや MCP に登録したアクションをそのまま呼び出せます。

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview: false` を設定します。

[診断](../guides/context.md#observing-calls)には、承認、拒否、`restore` を含め、アクションを直接呼び出すたびに `logger` を渡します。SDK は提案と一緒には保存しません。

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
  preview({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    if (!actionId) throw new Error('Approval required')
    return context.change(guests, revision, actionId)
  },
})

const bookingTools = { update }
```

ツール ID `booking.update` は固定です。スレッド内の提案にはそれぞれ固有の `actionId` が割り当てられ、承認済みの `revision` が含まれます。

このハンドラーには承認済みのリビジョンが必要です。即時実行に対応するハンドラーは、両方のフィールドがない場合も処理できるようにします。

コミット時に `change` はアクセス権、人数、承認済みのリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。これらはすべてアトミックに行う必要があります。

## スレッドのストレージ

承認には永続ストレージを使います。ここで `db` はアプリのデータベースアダプターで、すでに認証済みの所有者と対象の予約に範囲が限定されています。この例のメソッドはスナップショットを JSON テキストとして保存します。

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

SDK は `save` に不透明な文字列を渡します。新規スレッドでは `undefined` を `load` から返します。すべてのワーカーにまたがる排他ロックをスレッドごとに保持します。アクションの実行前に保存する処理の引き受け記録も含め、各保存は呼び出し元に戻る前にコミットする必要があります。ロック期間全体を 1 つのトランザクションで囲むと、このコミットが遅れてしまいます。

保存された契約を識別するために `version` を設定します。保存済みの操作の意味が変わるときは、この値を変更してください。

## アクションを関数として呼び出す

判断は最新の認証済みコンテキストと同じ利用者に範囲を限定したストレージを添えて、同じ関数に返します。

```ts
let result = await update({ guests: 4 }, { context, storage })
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = approved
    ? await update({ approve: result.actionId, context, storage })
    : await update({ reject: result.actionId, context, storage })
}
```

料金が変わったら新しい条件を表示し、改めて判断を求めます。関数は既定でツール ID を契約バージョンとして使います。`version` を指定する場合、確認時、判断時、`update.restore` で同じ値を渡します。

## フォームから承認を求める

**確認**を押したときは編集した業務フィールドだけを渡します。利用者が明示的に選択した後、認証済みのホストで判断を伝えるオプションを組み立てます。リクエスト本文やモデルの出力をオプションとして転送してはいけません。アクション ID は提案を識別するもので、権限を付与するものではありません。

```ts
let offer = await update({ guests: form.values().guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

認可済みのセッションにスレッド ID と表示したアクション ID を保存します。判断の処理には[上記の関数](#call-an-action-as-a-function)を使います。組み込みのチャットハンドラーはチャットのリクエストを受け付けます。フォームはモデルを使わずに専用のルートを利用できます。

### 承認の有効期間を設定する

提案の有効期間は既定で **15 分**です。5 分にするには `update`、`agent.run`、またはホストの `handle` のオプションで `context` と一緒に `approvalTimeoutMs: 5 * 60 * 1000` を渡します。ミリ秒単位の正の整数を指定します。有効期間は提案時に設定し、判断時には変更できません。起点は提案の発行時で、復元しても期限は変わりません。条件が変わると新しい提案にも同じ長さの有効期間が設定され、改めて判断が必要になります。次回の実行では、再度設定しない限り既定値に戻ります。

### 提案を編集する

提案を破棄して編集内容を確認するには、まず表示中のアクション ID を指定して拒否します。チャットでメッセージを送るだけでは提案は保留のままです。操作ごとに最新のコンテキストを使ってください。SDK は処理の開始時に編集済みの引数を取得します。

```ts
if (offer.status === 'pending') {
  const discarded = await update({ reject: offer.actionId, context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await update({ guests: form.values().guests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

拒否に失敗した場合や結果が不明な場合は処理を止め、元のスレッドを復元します。新しい提案を作成したら認可済みのセッションに保存したスレッド ID を置き換え、[改めて判断を求めます](#confirm-or-decline)。

<a id="from-a-question-to-a-confirmed-change"></a>

## チャットから承認を求める

「4 人だといくらですか？」に答えるため、アクションと一緒に[料金の照会](../../test/booking.ts)を登録します。モデルは提案を作らずに料金を問い合わせられます。承認用のプレビューは判断する本人にだけ表示されます。

設定済みのモデルと認可済みの予約コンテキストを使います。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, version: 'booking-v1' })
const offer = await agent.run('Change my booking to four.', { context, storage })
```

## MCP 経由で承認を求める

[認証済みのホストで判断を受け取ります](mcp.md#approve-a-change-in-the-host)。ツール、ストレージ、契約バージョンを再利用します。提案が変わった場合や応答が失われた場合にアプリで復元できるよう、利用者に尋ねる前にスレッド ID とアクション ID を保存します。

## 確定または拒否する

フォームの場合、以下の `agent.run` を `update` に置き換えます。チャットの場合、`confirmInApp` はアプリの UI です。対象、変更内容、警告、有効期限を表示します。提案ごとに明示的な承認または拒否を待ち、リクエストごとに認証済みのコンテキストを再構築します。[復旧](../guides/recovery.md)に備えて、表示した `actionId` をスレッド ID とともに保持します。

```ts
let result = offer
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = await agent.run(approved ? { approve: result.actionId, context, storage } : { reject: result.actionId, context, storage })
}
```

料金が変わると次のプレビューには新しいアクション ID が付きます。前の判断を再利用しないでください。変更が保存されたことを確認できるのは `result.status === 'executed'` の場合だけです。

## 書き込み結果が不明な場合に復旧する

切断後は利用者と予約を再確認し、最新のコンテキストを使います。フォームでは `update.restore`、チャットでは `agent.restore` を使います。再試行を検討する前に保存済みのスレッドを復元します。

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

プレビューがまだ承認待ちの場合は、復元した結果で同じ判断ループを使います。`outcome_unknown` の場合は、別の変更を提案する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

## 操作の通知をチャットと分ける

成功と表示するのは `executed` の場合だけです。レコードの再読み込みに失敗した場合は読み取りだけを再試行してください。

```ts
if (result.status === 'executed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## 既存のフォームで変更案を作成する

利用者はプレビューを依頼する前に提案された値を編集できます。ツールを持たないモデルがフォームに値を入力し、フォームが編集後の値で関数を直接呼び出します。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。それ以外は変換を伴わないフォーム用スキーマを使い、提案時に一度だけ変換します。

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## 関連情報

[保存とコミットの保証](../guides/approval.md#what-the-host-guarantees) · [復旧](../guides/recovery.md)

[料金計算](../../test/booking.ts) · [SQLite ストレージ](../../test/worker.mjs) · [フォームの承認](../../test/direct.mjs) · [アプリでの操作フロー](../../test/app-journeys.mjs)
