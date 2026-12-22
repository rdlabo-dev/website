---
title: "MCP サーバー · TypeScript"
sourceRevision: b3bdce93d60e4f4d3948469318507466cef02033f326d8d561681f699a8636d3
---

MCP クライアントはチャットエージェントを介さずに [`tables` ツール](README.md#read)を検出し、呼び出せます。クライアントは独自のループを実行します。サーバーにモデルは不要です。

```sh
npm install @agent-inside/mcp@0.3.0
```

## createMcpServer

公開するツールを渡します。公開検索の `tables` では `enabled: true` を設定しています。`enabled` を省略すると登録に失敗します。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

### async server.handle()

既存の Hono アプリでは、公開検索を Fetch ハンドラーにルーティングします。

```ts
app.all('/mcp', c => server.handle(c.req.raw))
```

非公開ツールには認証済みの呼び出し元の権限を含む `server.handle(c.req.raw, { context })` を渡します。呼び出し元の検証については [MCP の認可](../guides/authorization.md)を参照してください。

### クライアントから見える内容

クライアントがツール一覧を取得すると、`tables` が表示され、整数の `guests` 引数を取ることがわかります。検索例では `{"guests": 6}` を指定すると `20:00` だけが返ります。MCP 2026-07-28 をネゴシエーションしたクライアントは構造化コンテンツとして `["20:00"]` を受け取ります。旧クライアントには `{"result":["20:00"]}` が返ります。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソース、プロンプトはホストが管理します。

```ts
server.register(existingMcpServer, { context })
```

認可されたスコープごとに SDK サーバーを 1 つ使います。登録時に公開するツールを選び、呼び出しごとにアクセス権を再確認します。スコープが変わったらサーバーを作り直します。ホストのネイティブツールとは異なる名前を選んでください。

## ホストで変更を承認する

MCP と復旧には同じ[予約ツール](drafts.md#define-an-action)、ストレージ、バージョンを使います。確認画面では、認証済みユーザーの判断を待つ前にスレッド ID を記録してください。

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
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

提案が保留中なら再表示します。結果が不明なら[元の操作を確認](../concepts/recovery.md#restore-the-operation)します。

[TypeScript リファレンス](../api/@agent-inside.mcp.md#createmcpserver) · [登録テスト](../../test/mcp-read.mjs)
