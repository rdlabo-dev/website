---
title: "MCP サーバー · TypeScript"
sourceRevision: eed14e2f1d502af1f2f4a54ac0a26e534f5b72d57c4b698dd694aaa7bbd2f61f
---

公開検索を提供するローカルサーバーを起動します。MCP クライアントが独自のループを実行するため、モデルや API キーは不要です。

```sh
npm install @agent-inside/core @agent-inside/mcp zod @hono/node-server
```

## createMcpServer

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `name` | string | はい | — | サーバー名。 |
| `version` | string | はい | — | サーバーバージョン。 |
| `tools` | ツール名をキーとするマップ | はい | — | すべてのツールに `enabled` を設定します。 |
| `logger` | [ロガー](../guides/context.md#observing-calls) | いいえ | なし | 呼び出しとターンを記録します。 |
| `storage` | 関数 | アクション | なし | 現在のコンテキストを[スレッドのストレージ](approval.md#thread-storage)に対応付けます。 |
| `preview` | Boolean | いいえ | `true` | 承認に関するホストのポリシー。 |
| `approve` | 関数 | プレビュー付きのアクション | なし | `threadId` と `context` を含む承認待ちの提案を受け取ります。真偽値を返す Promise を返します。即時書き込みでは省略します。 |

ツールが必要とする場合は `context` を渡します。

| メソッド | 必須引数 | 戻り値 |
| --- | --- | --- |
| `handle(request, { context })` | Fetch の `request` | `Promise<Response>` |
| `register(server, { context })` | 既存の MCP `server` | 登録済みの `McpServer` |

このコードを `server.mts` として保存します。MCP では `enabled` の明示的な設定が必要です。

```ts
import { tool } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'
import { serve } from '@hono/node-server'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
serve({
  hostname: '127.0.0.1', port: 8000,
  fetch: request => new URL(request.url).pathname === '/mcp'
    ? server.handle(request) : new Response(null, { status: 404 }),
})
```

```sh
node server.mts
```

### クライアントから見える内容

別のターミナルから 6 人を指定して `tables` を呼び出します。`20:00` だけが返るはずです。

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Streamable HTTP クライアントで `http://127.0.0.1:8000/mcp` に接続してツールの一覧を取得します。この呼び出しに対して MCP 2026-07-28 は構造化コンテンツとして `["20:00"]` を返します。旧クライアントや上記のリクエストには `{"result":["20:00"]}` が返ります。

### async server.handle()

既存の Hono アプリでは `serve(...)` を `app.all('/mcp', c => server.handle(c.req.raw))` に置き換えます。

## 呼び出し元の間で権限を共有する

TypeScript アプリでは上記の `tool`、`z`、`createMcpServer` を再利用します。チャットの呼び出しには設定済みのモデルを使うため、料金が発生することがあります。例の利用者には 19:00 の予約を読み取る権限があります。実際のアプリでは[認証済みのリクエスト](../guides/authorization.md)から利用者を特定し、サービス側でアクセス権を再確認します。

```ts
import { createAgent } from '@agent-inside/core'

type Guest = { canView: boolean; time: string }
const booking = tool({
  enabled: (guest: Guest) => guest.canView,
  description: 'Read my booking time',
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

const tools = { booking }
const guest = { canView: true, time: '19:00' }
const time = await booking({}, { context: guest })

const agent = createAgent({ model, tools })
const reply = await agent.run('When is my booking?', { context: guest })

const privateServer = createMcpServer({ name: 'venue', version: '1', tools })
function handle(request: Request, guest: Guest) {
  return privateServer.handle(request, { context: guest })
}
```

MCP リクエストごとに現在の利用者を `handle` に渡します。

権限が拒否されると直接呼び出しは失敗し、チャットと MCP からはツールが見えなくなります。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソース、プロンプトはホストが管理します。

```ts
server.register(existingMcpServer)
```

非公開のツールでは第 2 引数に `{ context }` を渡し、認可の範囲ごとに 1 回登録します。登録時に公開するツールを選び、呼び出しごとにアクセス権を再確認します。範囲が変わったら再構築します。ホスト標準のツールと異なる名前を付けてください。アクションではストレージファクトリーにも同じ信頼済みのコンテキストが渡されます。

## ホストで変更を承認する

自分のプロジェクトから[定義済みのアクション](approval.md#define-an-action)とアダプターをインポートします。ストレージファクトリーはリクエストごとに対象を認証済みの利用者と予約に限定します。確認 UI は、利用者に判断を求める前にツール ID、バージョン、スレッド ID、表示したアクション ID を記録します。真偽値を返すのは明示的な判断があった場合だけです。

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { updateBooking } from './booking'
import { storageFor } from './database'
import { confirmBookingChange } from './mcp-ui'

const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools: { updateBooking }, version,
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

リクエストごとに、利用者の予約サービスを `context` として `server.handle` に渡します。

公開しているすべての変更を即時実行できるサーバーでは、登録時に `preview: false` を設定し、`approve` を省略します。書き込みを追跡するため、範囲を限定したストレージファクトリーは残します。クライアントはツールの引数でこのオプションを設定できません。

承認中に条件が変わると、MCP はアプリで新しい条件を確認するよう利用者に求めます。元の判断で新しい提案を承認することはできません。SDK が承認コールバックを呼び出すのはリクエストごとに 1 回だけです。以下のように保存済みのスレッドを開き直し、最新の提案を表示して、新しいアクション ID で[改めて判断を求めます](approval.md)。`tools/call` を繰り返さないでください。

### 失われた応答を復旧する

[上でインポートした](#approve-a-change-in-the-host)アクションとストレージファクトリーを使います。MCP サーバーのストレージは認証済みの所有者とリソースに範囲を限定し、復旧にも同じ範囲を使います。切断後は `tools/call` を繰り返さず、同じ設定と所有者の最新のコンテキストで保存済みのスレッドを開き直します。

```ts
const access = { context, storage: storageFor(context), version }
const result = await updateBooking.restore(threadId, access)
```

提案が承認待ちなら再表示します。明示的な承認を得たら `await updateBooking({ actionId: result.actionId, action: 'approve', ...access })` を使います。結果が不確かな場合は[元の操作を確認](../guides/recovery.md#restore-the-operation)します。

[TypeScript リファレンス](../reference/@agent-inside.mcp.md#createmcpserver) · [登録テスト](../../test/mcp-read.mjs)
