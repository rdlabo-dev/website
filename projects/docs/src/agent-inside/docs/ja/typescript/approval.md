---
title: "TypeScript プレビューと承認"
sourceRevision: "12f7ba54aca4fa7197031e2bc9c63d6ceda4d50cfe86ee1843c034652a495f6e"
---

ユーザーが「4 人だといくらですか？」と質問しただけで、エージェントが予約を 4 人に変更してはいけません。

「予約を 4 人に変更して」とはっきり依頼された場合はどうでしょうか。

合計が 100 ドルから 200 ドルに倍増するなら、ユーザーは新しい料金を見てから決めたいかもしれません。

Agent Inside はツールの実行前に一時停止してユーザーの承認を求められます。

> 今夜の予約 B42 を変更しますか？
> - 人数 2 人 → 4 人
> - 合計 100 ドル → 200 ドル
>
> 承認または拒否

ユーザーが提案を承認すると Agent Inside は料金を再確認します。200 ドルから 220 ドルに上がっていたら SDK が新しい提案を返し、再度承認を求めます。新しい合計にユーザーが同意するまで予約は 2 人のままです。

このガイドでは人数変更の承認を求め、ユーザーが承認した条件で操作を再開する方法を説明します。

[API キーなしで料金変更と再承認を試す](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)

## ツールを実行する前に承認を求める

予約を更新する前に承認を求めるには、ツールに `preview` コールバックを追加します。

ツールでは提案の作成と承認済みの変更の適用を分けます。

| 手順 | 用途 | 予約を 2 人から 4 人に変更する場合 |
| --- | --- | --- |
| `preview` | ユーザー向けの提案を作る | 予約は 2 人のまま、合計が 100 ドルから 200 ドルに上がることを表示する |
| `execute` | 承認された変更を適用する | 承認済みの条件が今も成立することを確認し、予約を 4 人に変更する |

### 変更をプレビューする

予約 B42 は 1 人 50 ドルの 2 人分です。アプリで予約を特定し、ユーザーの権限を確認します。両方を `booking` と `permission` の各フィールドに入れて `Context` で渡します。

```ts id=approval-booking
const booking = { id: 'B42', guests: 2, total: 100, price: 50 }

type Context = {
  booking: typeof booking
  permission: 'none' | 'readonly' | 'readwrite'
}
```

<!-- text=approval-quote -->
まず新しい合計金額を計算する `quote()` を定義します。次の 3 つのプロパティを持つオブジェクトを返します。

<!-- text=approval-fields -->
| プロパティ | 用途 |
| --- | --- |
| `summary` | 確認ダイアログに表示する提案の短い説明 |
| `changes` | 変更前後の人数と料金 |
| `revision` | 予約 ID と変更前後の人数・合計を組み合わせた文字列。人数と料金が同じ予約を ID で区別する |

```ts id=approval-quote
function quote(booking: Context['booking'], guests: number) {
  const total = guests * booking.price
  return {
    revision: JSON.stringify([booking.id, booking.guests, booking.total, guests, total]),
    summary: `Change booking ${booking.id} for tonight?`,
    changes: {
      guests: { before: booking.guests, after: guests },
      total: { before: booking.total, after: total },
    },
  }
}
```

4 人分の見積もりを確認します。

```ts id=approval-inspect-quote
console.log(quote(booking, 4))
```

```json id=approval-quote-result
{
  "revision": "[\"B42\",2,100,4,200]",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

<!-- text=approval-dialog -->
冒頭のダイアログは確認文を `summary` プロパティから、人数と合計金額を `changes` から取得します。

### 承認された変更を適用する

人数を変更する `updateBooking` を定義します。`preview` コールバックを渡す際には、ツールを識別する固定の `id` も設定します。

```ts id=approval-update-booking
import { tool, type ToolContext, VersionConflictError } from '@agent-inside/core'
import { z } from 'zod'

export const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the guest count on a booking',
  enabled: (context: Context) => context.permission === 'readwrite',
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview: ({ guests }, { context }: ToolContext<Context>) => quote(context.booking, guests),
  execute({ guests }, { context, revision, actionId }) {
    if (!revision || !actionId || context.permission !== 'readwrite') {
      throw new Error('Approval and write access required')
    }
    const { booking } = context
    const current = quote(booking, guests)
    if (revision !== current.revision) {
      throw new VersionConflictError()
    }
    booking.guests = guests
    booking.total = current.changes.total.after
    return { status: 'completed' as const, text: `Guest count updated to ${guests}. The total is $${booking.total}.` }
  },
})
```

4 人分の席を用意できない場合は、`preview` でアプリケーションエラーを送出します。ツールを直接呼び出した場合や `agent.run()` を使った場合は、エラーが呼び出し元に伝わります。HTTP と MCP では例外の詳細は公開されません。最初の確認で失敗すると、提案は保存されません。承認時の再確認で失敗すると、予約は変更されず、元の提案は承認待ちのままです。

ユーザーが承認すると SDK は `preview` を再度呼び出し、`revision` を元の提案の値と比較します。その確認直後にも料金は変わりうるため、`execute` では保存の直前に `quote()` をもう一度呼びます。

| 確認するタイミング | 条件が変わっていた場合の動作 |
| --- | --- |
| 承認時の `preview` | SDK がステータス `pending` の新しい提案を返す。改めて承認を求める |
| `execute` で保存する直前 | アプリが更新を止めて `VersionConflictError` を送出する。SDK は呼び出し元に `not_executed` を返す |

`preview: false` を指定した場合も、空席と料金の確認と書き込みを 1 つのアトミックな操作として実行してください。書き込みが行われなかったと断言できる場合に限り、`VersionConflictError` を送出します。`preview: false` で直接即時実行すると、例外はアプリに渡されます。書き込みが成功した可能性がある場合は、元の操作を確認してから再試行します。

## 料金変更時の動作をテストする

<!-- text=approval-test -->
アサーションを使い、ユーザーが新料金を承認するまで予約が変わらないことを確認します。

### 書き込み権限を確認する

`updateBooking` を読み取り専用の権限を持つユーザーとして直接呼び出します。

```ts id=approval-test-permissions
import assert from 'node:assert/strict'
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const reader: Context = { booking, permission: 'readonly' }
await assert.rejects(updateBooking({ guests: 4 }, { context: reader, storage }), /Access denied/)
assert.equal(booking.guests, 2)
```

権限が `readonly` なら `Error: Access denied` が発生します。提案は作成されず、予約も変わりません。

### 料金が変わったら改めて承認を求める

今度は `updateBooking` を書き込み権限のあるユーザーとして 4 人で呼び出します。ステータス `pending` はツールがユーザーの判断を待っていることを示します。予約はまだ 2 人です。

```ts id=approval-propose
const context: Context = { booking, permission: 'readwrite' }
const initial = await updateBooking({ guests: 4 }, { context, storage })
assert.equal(initial.status, 'pending')
console.log(initial.changes) // 合計 $100 → $200

assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

ユーザーが 200 ドルの提案を見ている間に 1 人あたりの料金が 50 ドルから 55 ドルに上がったとします。画面に表示した提案の `actionId` を渡し、ユーザーが「承認」を選んだ状況を再現します。

```ts id=approval-reprice
booking.price = 55
const revised = await updateBooking({
  actionId: initial.actionId, action: 'approve', context, storage,
})
assert.equal(revised.status, 'pending')
assert.notEqual(revised.actionId, initial.actionId)
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
console.log(revised.changes) // 合計 $100 → $220
```

ステータスは再び `pending` です。新しい提案の ID は異なり、元の予約は変わっていません。

### 承認または拒否

新しい料金を表示します。ユーザーが承認したら今度は `revised.actionId` を渡します。

```ts id=approval-approve
const result = await updateBooking({
  actionId: revised.actionId, action: 'approve', context, storage,
})
assert.equal(result.status, 'executed')
assert.equal(booking.guests, 4)
assert.equal(booking.total, 220)
```

拒否する場合を試すには、最後の承認手順を次のコードに置き換え、最初から実行し直します。

```ts id=approval-reject
const result = await updateBooking({
  actionId: revised.actionId, action: 'reject', context, storage,
})
assert.equal(result.status, 'rejected')
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

各段階で提案された合計と実際の予約の合計を比較します。最後の 2 行は 220 ドルの提案に対する 2 通りの結果です。

| ユーザーの操作 | ステータス | 予約人数 | 予約の合計金額 | 提案の合計金額 |
| --- | --- | ---: | ---: | ---: |
| 変更前 | — | 2 | $100 | — |
| 4 人への変更を依頼 | `pending` | 2 | $100 | $200 |
| 値上げ後に 200 ドルの提案を承認 | `pending` | 2 | $100 | $220 |
| 220 ドルの提案を承認 | `executed` | 4 | $220 | — |
| 220 ドルの提案を拒否 | `rejected` | 2 | $100 | — |

## アプリで承認を求める

直接呼び出した `updateBooking` ツールを[既存のフォーム](#request-approval-in-a-form)、[AI チャット](#request-approval-in-chat)、[MCP サーバー](#request-approval-over-mcp)でも使えます。

新しい料金の計算と承認済みの条件の確認はツールが行います。各インターフェースには、提案を表示してユーザーの判断をツールに返す仕組みを用意します。

各例は [`updateBooking` の定義](#ask-for-approval-before-running-a-tool)から始め、個別に試します。料金変更のテストが終わったら 1 人 50 ドルの 2 人分、合計 100 ドルの予約に戻します。

### 確認ダイアログを作る

ステータスが `pending` なら画面で予約を特定し、`summary` と `changes` を使って冒頭のダイアログを表示します。`warnings` があれば表示し、`expiresAt` を日時に変換して提案の有効期限を伝えます。

提案の識別と条件の確認には、ダイアログとツールで異なる値を使います。

| フィールド | 定義・取得する場所 | 識別するもの |
| --- | --- | --- |
| `id` | `tool()` によるツール定義 | ツール（ここでは `booking.update`） |
| `toolId` | 承認待ちの結果 | 提案を作成したツール |
| `threadId` | 結果 | 最初の依頼から完了までの一連の操作 |
| `actionId` | 承認待ちの結果 | ユーザーに表示した個別の提案 |
| `revision` | `preview` が返し、`execute` に渡される | 対象の予約と、ユーザーに承認を求める条件 |

同じスレッド内でも提案が差し替わると新しい `actionId` が付きます。UI に送る承認待ちの結果に `revision` は含めません。

読み書きのたびに認証済みユーザーが予約にアクセスできるか確認します。ダイアログを開く前に、スレッド ID と表示する提案の ID をユーザーのセッションに保存します。判断せずに閉じると提案は承認待ちのままです。

複数のリクエストにまたがる場合は[永続ストレージ](storage.md#choose-a-storage-format)を使います。リクエストごとに認証済みユーザーの現在の権限と対象の予約から `context` を組み立て直します。

### フォームで承認を求める

ユーザーが「変更を確認」を選んだら、フォームの人数を `guests` に読み込んで `updateBooking` に渡します。承認または拒否の引数はサーバーで組み立てます。モデルの出力や未処理のリクエスト本文を直接 `updateBooking` に転送してはいけません。

```ts id=approval-form-offer
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const guests = 4

let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) {
  throw new Error('Missing thread ID')
}
```

送信時にはユーザーのセッションから保存済みの提案 `offer` を取得します。フォームに表示した ID を `submittedActionId` に、ユーザーの判断を真偽値 `approved` に入れます。ツールが別の承認待ちの提案を返したら、ダイアログの更新前にセッション内の提案と ID を置き換えます。

```ts id=approval-form-decision
if (offer.status === 'pending') {
  if (submittedActionId !== offer.actionId || typeof approved !== 'boolean') {
    throw new Error('Review the current proposal')
  }
  const decision = await updateBooking({
    actionId: offer.actionId, action: approved ? 'approve' : 'reject', context, storage,
  })
  if (decision.status === 'pending') {
    offer = decision
  }
  console.log(decision.status)
}
```

### チャットで承認を求める

`updateBooking` をチャットエージェントに登録します。ツールに `preview` コールバックがあると、`createAgent()` には `version` が必要です。

ここでは `booking-v1` がツール契約を識別します。承認時に SDK は提案作成時の契約と一致することを確認します。スレッドのバージョンは保存ごとに増え、`revision` は見積もりの条件を反映します。

```ts id=approval-chat-agent
import { createAgent, memoryStorage } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { updateBooking },
  version: 'booking-v1',
})
const chatResult = await agent.run('Change my booking to four guests.', { context, storage })
```

[初回の応答が届かなかった場合に復元](storage.md#recover-a-missing-first-reply)できるよう、質問を送る前に UUID を保存し、`newThreadId` として渡します。次のリクエストを送る前に同じ ID で復元します。エージェントまたは MCP 経由で即時に書き込む場合、SDK は `revision` を渡さず `actionId` を渡します。結果が不明なときはこの ID で処理記録を検索します。直接即時実行する場合は、アプリ独自のリクエスト ID が必要です。1 つのスレッドに複数の操作が含まれることがあります。

提案は判断する権限があるユーザーだけに表示します。「4 人だといくらですか？」などの質問には、`updateBooking` と同じ料金計算ロジックを使う読み取り専用ツールを別に登録します。

ステータスが `pending` の間、`decide()` はアプリの関数 `confirmBookingChange()` を呼んでダイアログを開きます。承認時には `true`、拒否時には `false`、判断せずに閉じたときには `undefined` を返すよう実装します。

```ts id=approval-chat-decide
import type { Result } from '@agent-inside/core'

type Pending = Extract<Result, { status: 'pending' }>

async function decide(
  result: Result,
  confirmBookingChange: (offer: Pending) => Promise<boolean | undefined>,
) {
  while (result.status === 'pending') {
    const approved = await confirmBookingChange(result)
    if (typeof approved !== 'boolean') {
      break
    }
    result = await agent.run({
      actionId: result.actionId,
      action: approved ? 'approve' : 'reject',
      context,
      storage,
    })
  }
  return result
}
```

`agent.run()` の結果と `confirmBookingChange()` コールバックを `decide()` に渡します。

```ts id=approval-chat-result
const chatDecision = await decide(chatResult, confirmBookingChange)
if (chatDecision.status === 'executed') {
  console.log('Booking updated.')
}
```

ツールが再度 `pending` を返すと次のループで新しい提案を表示します。ダイアログを閉じると判断を送信せずにループを抜けます。

この例では同じプロセスで判断を待ちます。別のリクエストで判断を受け取る場合は、`agent.run()` にユーザーの現在の権限を含む最新の `context` を渡します。

### MCP 経由で承認を求める

MCP サーバーが判断を求めるのはツール呼び出しごとに 1 回だけです。料金が変わった場合の新しい提案の扱いはインターフェースによって異なります。

| インターフェース | 料金変更時の動作 |
| --- | --- |
| フォーム | `updateBooking` からの新しい提案でダイアログを更新する |
| チャット | `decide()` が `agent.run()` からの新しい提案でダイアログを開き直す |
| MCP | クライアントがツールエラーを受け取る。ホストが元のスレッドから新しい提案を取得し、ユーザーに表示する |

MCP サーバーに `updateBooking` を登録するには、次の 2 つの関数をアプリから渡します。

- `storageFor` は認証済みのユーザーと対象の予約に範囲を限定したストレージを返します。
- `approve` はそのユーザーに提案を表示し、承認なら `true`、拒否なら `false` を返します。ダイアログが閉じられたら例外を送出して判断処理を止めます。MCP クライアントにはツールエラーが返り、提案は承認待ちのままです。

```ts id=approval-mcp-server
import { createMcpServer } from '@agent-inside/mcp'
import type { Result, ThreadStorage } from '@agent-inside/core'

type BookingOffer = Extract<Result, { status: 'pending' }> & {
  threadId: string
  context: Context
}

const version = 'booking-v1'

function createBookingServer(
  storageFor: (context: Context) => ThreadStorage,
  approve: (offer: BookingOffer) => Promise<boolean>,
) {
  return createMcpServer({
    name: 'restaurant',
    version,
    tools: { updateBooking },
    storage: storageFor,
    approve,
  })
}
```

<!-- text=approval-server -->
両関数を `createBookingServer()` に渡します。リクエストごとにユーザーの権限と予約を確認し、`context` に含めて `server.handle()` に渡します。

ホストでは認可されたユーザーだけが操作できる UI で判断を受け取ります。ツールの引数や MCP クライアントの申告だけでは承認を証明できません。ダイアログを開く前に、ツール ID、サーバーバージョン、スレッド ID、提案 ID をユーザーと予約に紐付けて記録します。

#### 条件が変わったら改めて承認を求める

料金変更でツールエラーが発生した時点で、新しい提案はすでに元のスレッドにあります。ホストは `updateBooking.restore()` で取得します。`tools/call` は再送しないでください。

次の関数に保存したスレッド ID、ユーザーと予約を再確認した最新の `context`、ストレージを選ぶ `storageFor`、コールバック `confirmOffer` を渡します。`confirmOffer` は最新の提案を表示し、承認なら `true`、拒否なら `false`、ダイアログを閉じた場合は `undefined` を返すようにします。復元にも判断にも元のサーバーの `version` を使います。

```ts id=approval-mcp-review
async function reviewBooking(
  threadId: string,
  context: Context,
  storageFor: (context: Context) => ThreadStorage,
  confirmOffer: (offer: BookingOffer) => Promise<boolean | undefined>,
) {
  const access = { context, storage: storageFor(context), version }
  const result = await updateBooking.restore(threadId, access)
  if (result?.status !== 'pending') {
    return result
  }

  const approved = await confirmOffer({ ...result, threadId, context })
  if (typeof approved !== 'boolean') {
    return result
  }
  return updateBooking({
    ...access,
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
  })
}
```

`confirmOffer` で新しい提案 ID を記録してから表示します。ユーザーがダイアログを閉じたら判断を送信せずに終了します。判断の結果が再び `pending` なら最新の条件の確認を求めます。結果を確認できない場合は[元の操作を調べます](#recover-when-no-response-arrives-after-approval)。

## 承認待ちの提案を管理する

[フォームの例](#request-approval-in-a-form)でアプリが 4 人分の提案を表示した直後に戻ります。

### ユーザーが提案を編集できるようにする

人数を 3 人に変更するとします。新しい人数を `editedGuests` に読み込み、4 人の提案を拒否してから 3 人の提案を作ります。

```ts id=approval-edit
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') {
    throw new Error('Restore the original thread')
  }
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) {
    throw new Error('Missing thread ID')
  }
}
```

新しい提案ができたらセッションのスレッド ID と提案 ID を置き換え、3 人分の合計を表示します。元の提案を拒否できたかわからない場合は、次のリクエストを送る前に元のスレッドを確認します。

### 承認待ちの提案を復元する

判断する前にユーザーがページを再読み込みしたらセッションのスレッド ID を `updateBooking.restore()` に渡します。引き続き予約を変更する権限があることを確認し、その予約のストレージを使います。

```ts id=approval-restore
const pendingOffer = await updateBooking.restore(threadId, { context, storage })
if (pendingOffer?.status === 'pending') {
  console.log(pendingOffer.summary, pendingOffer.changes)
}
```

ステータスが `pending` なら、復元した提案の ID でダイアログを開き直します。

### 承認の有効期間を設定する

見積もりを 5 分間だけ有効にするには `approvalTimeoutMs` を[提案の作成時](#request-approval-in-a-form)に設定します。

```diff id=approval-timeout
- let offer = await updateBooking({ guests }, { context, storage })
+ let offer = await updateBooking({ guests }, { context, storage, approvalTimeoutMs: 5 * 60 * 1000 })
```

既定の承認期間は 15 分です。

## 予約サービスに変更を保存する

ここまではツールで `booking` の人数と合計を直接更新しました。実際のサービスでは、ユーザーが提案を確認している間に別の客が最後の席を予約したり、スタッフが料金を変更したりすることがあります。

### 権限と条件を確認する

4 人で 220 ドルの予約を承認しても、保存時点では 2 席しか空いていないかもしれません。データベースを更新する直前に `preview` の空席と料金を再確認します。

承認に影響しうる条件をすべて `revision` に含めるよう `quote()` を実装します。予約 ID、人数、料金のほかに空席状況や手数料も該当する場合があります。`execute` では予約、空席、料金の行をロックし、同じトランザクション内で書き込み権限と現在の条件を確認します。

4 人を案内できなくなった場合は予約を変更せず `VersionConflictError` を送出します。アプリは `not_executed` を受け取り、予約が変わらなかったことをユーザーに伝えます。

「全額返金される場合だけキャンセルして」のような条件付きの依頼では、提案時と保存直前の両方で条件が成立していることを確認します。

### 書き込みの重複を防ぐ

ユーザーが承認を 2 回選択しても同じ提案での予約更新は 1 回までです。SDK が[スレッドのバージョンを確認](storage.md#prevent-conflicting-updates)し、1 件のリクエストだけが `execute` を実行できるようにします。

予約サービス側でも提案ごとに更新を 1 回に制限します。たとえば PostgreSQL では `scope_id`（認可範囲）と `action_id`（提案 ID）の 2 列の組に一意制約を追加し、予約を更新するトランザクションの冒頭でこの組を挿入します。

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

初回の挿入では提案 ID が返るので更新を続けます。すでにこの組が存在すれば挿入で行は返りません。元の操作の結果を確認し、予約を再度更新せずに終了します。

### 処理記録を保存する

予約サービスは、どの提案でどの予約がどう変わったかを記録します。この結果の記録が処理記録です。

<!-- text=approval-receipt -->
`execute` が返すオブジェクトでは `text` に確認メッセージを設定し、`status` に `completed` を指定します。両プロパティを出力スキーマに含めます。確認メッセージには非公開の情報を含めないでください。

スレッドで変更を追跡する場合は、`text` を UTF-8 で 4,096 バイト（4 KiB）以内に収めます。内容が空か空白だけの場合、または上限を超えた場合は、SDK は返信と保存済みスレッドの両方で確認メッセージ全体を「Action completed.」に置き換えます。完了した書き込みは取り消されません。

この例では 2 人から 4 人への変更と最終的な合計 220 ドルを先ほど挿入した行に記録します。予約の更新と処理記録はまとめてコミットします。失敗した場合、提案 ID を含めて両方の書き込みをロールバックできます。

| 保存先 | 保存内容 |
| --- | --- |
| `ThreadStorage` を通して使う SDK のストレージ | 会話履歴、承認待ちの提案、エージェントの実行状態と結果 |
| 予約サービスのデータベース | 確定した人数と料金、提案 ID ごとの処理記録 |

SDK が[スレッドを保存](storage.md#save-even-when-there-are-no-new-messages)するトランザクションは、予約サービスが予約と処理記録を保存するトランザクションとは別です。

## 承認後に応答がない場合の復旧

ユーザーが承認を選んだ直後に切断したとします。確認メッセージが出なくても予約はすでに変わっている可能性があります。

フォームではダイアログを開く前に保存したスレッド ID で元の操作を確認します。必ず変更を再送する前に行います。

```ts id=approval-recover
const saved = await updateBooking.restore(threadId, { context, storage })
console.log(saved?.status)
```

チャットでは [`agent.restore()`](agent.md#retrieve-a-conversation) を使います。MCP では[元のサーバーバージョンを指定](#request-approval-again-when-the-terms-change)して `updateBooking.restore()` を呼び出します。

| 復元されたステータス | 意味 |
| --- | --- |
| `pending` | 最新の提案がユーザーの判断を待っている |
| `executed` | 予約変更が確定した |
| `rejected` | ユーザーが提案を拒否した |
| `not_executed` | 予約が変わっていないことを確認できた |
| `outcome_unknown` | 予約が変わったか不明 |

<!-- text=approval-expiry -->
提案の期限が切れると `updateBooking.restore()` が `null` を返すことがあります。結果が不明なら[元の操作を確認](#check-an-operation-with-an-unknown-outcome)してください。

### 確定した変更を表示する

復元した提案 ID と送信した ID が一致することを確認し、予約サービスの処理記録から確定した人数と料金を表示します。最新の予約情報を読み取れない場合は読み取りだけを再試行します。

### 結果が不明な操作を確認する

予約サービスが変更をコミットした直後にサーバーが停止すると、SDK が結果を保存できないことがあります。スレッドには実行開始だけが記録され、復元すると `outcome_unknown` が返ります。

復元した `actionId` とダイアログを開く前に保存した提案 ID を照合します。その ID で予約サービスの処理記録を検索します。見つからない場合は処理中の可能性があります。[元の操作の結果を確認](../reference/errors.md#when-the-outcome-is-unknown)できるまで、変更の再送は待ってください。

## まとめ

<!-- text=approval-summary -->
`preview` と `execute` を `updateBooking` に定義すれば、フォーム、AI チャット、MCP のすべてで同じ料金計算を使い、同じ承認条件を確認できます。

[ストレージ](storage.md)が提案と実行状態を保持します。アプリを閉じても、期限内なら再び開いて最新の条件を確認し判断できます。

予約サービスでは保存直前に承認条件を再確認し、提案 ID ごとに更新を 1 回だけ許可します。応答が届かない場合はその ID で処理記録を照会してから次の対応を決めます。

- [プレビューのフィールドと承認のパラメーター](../reference/typescript-approval.md)
