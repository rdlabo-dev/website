---
title: "MCP サーバー · TypeScript"
sourceRevision: 5ec25a7eb88813edd5d00c3db0ed2ff90c6844216eb37503e9bfb2fa37d776cc
---

[有効にしたツール](README.md#context-and-permissions)を MCP クライアントに公開します。クライアントは独自のループを実行します。サーバーにモデルは不要です。

`npm install @agent-inside/mcp@0.3.0`

## createMcpServer

アプリの公開ツール `tables` を使うには、`server.handle` を Fetch ハンドラーとしてマウントします。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[リクエストを認証](../guides/authorization.md)し、非公開ツールには `server.handle(request, { context })` で最新のコンテキストを渡します。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソースやプロンプトの管理はホストが担当します。

`server.register(existingMcpServer, { context })` を `createMcpServer` が返すアダプターで呼びます。認可されたスコープごとに SDK サーバーを 1 つ使います。公開するツールは登録時に選択し、使用時に再度アクセス権を確認します。スコープが変わったらサーバーを作り直します。ネイティブツールも含めて名前が重複しないようにします。

[登録テスト](../../test/mcp-read.mjs)を参照してください。

## ホストで変更を承認する

利用者に尋ねる前にスレッド ID を記録します。変更を復旧するエージェントと[予約ツール](drafts.md#from-a-question-to-a-confirmed-change)、ストレージ、バージョンを共有します。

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

切断後にツールを再度呼び出さないでください。復旧するには、同じ認可済み所有者で `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` を呼びます。

[ホストによる承認と復旧](../concepts/approval.md#mcp) · [TypeScript リファレンス](../api/@agent-inside.mcp.md#createmcpserver)
