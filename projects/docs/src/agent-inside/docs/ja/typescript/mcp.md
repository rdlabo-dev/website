---
title: "チャットと MCP で読み取りを共有する"
sourceRevision: d17ac86ca279df19277c6a9fbe8b11b769548d1f6ef84a1adb90bded8630d802
---

アプリ内チャットと同じツールで、外部アシスタントからも空席を検索できます。モデルはアシスタント側が用意します。[MCP パッケージ](../../sdk/typescript/mcp/README.md)を使って Streamable HTTP を提供します。

## 権限ルールを共有する

[最初の会話のためのツール](README.md)を範囲内に保持してください。MCPパッケージを、Coreと同じバージョンで追加してください。

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  return mcp.handle(c.req.raw, { context: c.get('principal') });
});
```

最初の検索では公開店舗 1 件に `enabled: true` を使います。非公開のテーブルを扱う場合は共有ツールに `enabled: (user: VenueUser) => user.canViewTables` を設定し、チャットと MCP の両方に認証済みユーザーを渡します。検索を[呼び出し元の店舗](../../sdk/typescript/mcp/README.md#supply-a-service-per-request)に紐付けます。

チャットと MCP で同じ `enabled` 述語を使います。ミドルウェアから信頼できるコンテキストを渡し、店舗の所有権はサービスで確認します。Bearer トークンの場合、呼び出し元のコンテキストを構築する際に[有効な OAuth スコープを適用](../../sdk/typescript/auth/README.md#define-your-policy)します。

## 呼び出し元が参照できる範囲を確認する

無効なツールは検出されず、直接呼び出すこともできません。公開可能なフィールドだけを返します。見積もりには実行権限とは別に[プレビューのアクセス権](tools.md#ask-what-would-change)を付与します。MCP 経由の保護された書き込みでは[ホストが承認を取得して消費する必要があります](../../sdk/typescript/mcp/README.md#host-approval)。
