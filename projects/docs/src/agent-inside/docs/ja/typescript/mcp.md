---
title: "MCP サーバー · TypeScript"
sourceRevision: 43de725defdd666c35e16c0de35dc60d07917e53bfe6f035d147f1fc1fe923f7
---

公開検索を提供するローカルサーバーを起動します。MCP クライアントが独自のループを実行するため、モデルや API キーは不要です。

```sh
npm install @agent-inside/core@0.3.0 @agent-inside/mcp@0.3.0 zod@^4.5.4 @hono/node-server@2
```

## createMcpServer

このコードを `server.mjs` として保存します（Node.js 24）。MCP では `enabled` を明示的に設定する必要があります。

```js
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
node server.mjs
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

非公開ツールには第 2 引数として `{ context }` を渡し、認可されたスコープごとに SDK サーバーを 1 つ使います。登録時に公開するツールを選び、呼び出しごとにアクセス権を再確認します。スコープが変わったらサーバーを作り直します。ホストのネイティブツールとは異なる名前を選んでください。

## ホストで変更を承認する

MCP と復旧には同じ[予約ツール](approval.md#define-an-action)、ストレージ、バージョンを使います。確認画面では、認証済みユーザーの判断を待つ前にスレッド ID を記録してください。

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  // プレビューのフィールドと expiresAt は引き続きトップレベルでも利用できます。
  async approve({ threadId, actionId, context, interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

### 失われた応答を復旧する

切断後に `tools/call` を繰り返してはいけません。同じ設定と所有者の最新のコンテキストで保存済みスレッドを開き直します。

```ts
import { createAgent } from '@agent-inside/core'

const actions = createAgent({ tools, storage, version })
const result = await actions.thread({ id: threadId }).restore({ context })
```

提案が保留中なら再表示します。結果が不明なら[元の操作を確認](../guides/recovery.md#restore-the-operation)します。

[TypeScript リファレンス](../reference/@agent-inside.mcp.md#createmcpserver) · [登録テスト](../../test/mcp-read.mjs)
