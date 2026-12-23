---
title: "TypeScript クイックスタート"
sourceRevision: 8766da47b79e2deb65986acfd7d67f1518c33e31e390700dd95ee0b4f965882e
---

一度定義したツールは、直接呼び出すことも、チャットエージェントや MCP サーバーを介して呼び出すこともできます。どの経路でも同じ権限チェックと承認ルールが適用されます。

## 1. ツールを作成する

`tool()` はアプリの操作を呼び出し可能な関数に変えます。SDK は `inputSchema` で引数を検証して `execute` を呼び出し、`outputSchema` で結果を検証します。

ここでは 1 人あたり `$50` のレストランを例にします。モデルや API キーを使わずに、メモリ上にある予約の人数を 2 人から 4 人に変更します。

```sh
npm install @agent-inside/core zod
```

<!-- quickstart ts -->

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const booking = { guests: 2 }
const total = (guests: number) => guests * 50

const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.string(),
  execute({ guests }) {
    booking.guests = guests
    return '$' + total(guests)
  },
})

const result = await updateBooking({ guests: 4 })
console.log(result) // $200
```

`updateBooking` を呼び出すと予約がすぐに更新され、`$200` が返ります。次の 2 ステップで権限チェックと料金を確認する手順を追加します。

## 2. `enabled` でアクセスを制御する

`enabled` でツールを実行できる人を制限します。アプリはツールの呼び出し時に、ログイン済みユーザーの ID や権限を `context` に含めて渡せます。SDK はそのコンテキストで `enabled` を呼び出します。

```diff
  const updateBooking = tool({
    id: 'booking.update',
+   enabled: (guest: { canChange: boolean }) => guest.canChange,
    description: 'Change the number of guests on my booking',
```

呼び出しを許可する場合は `true`、拒否する場合は `false` を返します。ここではアプリが利用者の権限を確認し、結果を `context.canChange` に保存済みです。

```diff
- const result = await updateBooking({ guests: 4 })
+ const result = await updateBooking({ guests: 4 }, { context })
```

`canChange` が `false` の場合、直接呼び出すと予約を変更する前に `Error: Access denied` が発生します。

## 3. 変更をプレビューする

予約を変更する権限があっても、先に料金を確認したい場合があります。更新前に処理を一時停止して承認を待つように、`preview` を追加します。

```diff
    enabled: (guest: { canChange: boolean }) => guest.canChange,
+   preview: ({ guests }) => ({
+     revision: String(booking.guests),
+     summary: 'Change my booking?',
+     changes: { guests, total: total(guests) },
+   }),
    description: 'Change the number of guests on my booking',
```

利用者が確認できるように、短い概要（`summary`）と変更案（`changes`）を返します。SDK は非公開の `revision` を使って予約の変更を検出します。ここで変更できるのは人数だけです。以下の各例は元の 2 人分の予約から始めます。

| | 現在 | 変更案 |
| --- | ---: | ---: |
| 人数 | 2 | 4 |
| 合計 | $100 | $200 |

実際の予約では、提案に影響するすべての条件をリビジョンに含めます。[保存時に再確認](approval.md#define-an-action)し、書き込みはアクション ID ごとに最大 1 回とします。

## 4. ツールを直接呼び出す

フォームから `updateBooking` に人数を直接渡せます。`preview` を有効にすると、SDK は[この利用者に範囲を限定した `storage`](approval.md#thread-storage) に提案を保存し、利用者の判断を待ちます。

```ts
const result = await updateBooking({ guests: 4 }, { context, storage })
```

`result.status` が `pending` の間、予約はまだ 2 人のままです。`result.summary`、`result.changes`、警告があればその内容、有効期限を表示します。利用者が承認を選んだら、表示中の提案の `actionId` を同じ関数に返します。

```ts
if (result.status === 'pending') {
  const next = await updateBooking({
    actionId: result.actionId, action: 'approve', context, storage,
  })
}
```

利用者が拒否した場合は `reject` を使います。`next.status` が再び `pending` になった場合は、新しい提案を表示し、新しい `actionId` で改めて判断を待ちます。更新が確定したと判断できるのは `executed` の場合だけです。

## 5. チャットでツールを使う

メッセージから[チャットモデル](agent.md)が人数を提案できるよう、`updateBooking` を `tools` に登録します。`context` と `storage` は引き続きアプリが渡します。保存した提案を開き直すときは同じ `version` を使います。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const result = await agent.run('Change my booking to four.', { context, storage })
```

[Playground で試してみましょう](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。`$200` の提案で「Approve」を選びます。SDK が提案を再確認する直前に、デモでは料金が `$220` に上がります。

ツールも引数も変わっていません。ただし、利用者が承認したのは `$200` なので、新しい料金には改めて承認が必要です。利用者が「Approve $220」を選ぶまで、「Writes」は 0 のままです。

## 6. MCP でツールを公開する

クライアントから予約変更を依頼できるよう、同じツールを [MCP サーバー](mcp.md#approve-a-change-in-the-host)に登録します。人数はクライアントが渡し、承認は引き続きアプリで管理します。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant', version: 'booking-v1',
  tools: { updateBooking },
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

`server.handle` に呼び出し元の `context` を渡します。アプリの `storageFor` が呼び出し元のストレージを選び、`confirmBookingChange` が利用者に承認または拒否を求めます。

[ツールのオプション](tools.md) · [承認とストレージ](approval.md) · [対応する実行環境](../README.md#runtime-support)
