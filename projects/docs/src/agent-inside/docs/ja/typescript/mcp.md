---
title: "チャットと MCP で読み取りを共有する"
sourceRevision: 2b10b85ef7bc72baa4615cc9054f2adec9e655196ee9325ca6db0ec8c2735722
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
  const user = c.get('principal');
  return mcp.handle(c.req.raw, {
    context: {},
    allowedTools: user.canViewTables ? ['tables'] : [],
  });
});
```

あなたのミドルウェアが、認証されたユーザーを提供します。このルックアップを [呼び出し元の店舗](../../sdk/typescript/mcp/README.md#supply-a-service-per-request) にバインドしてください。

[共有カタログ](tools.md#share-a-catalog-across-requests)については、`tables.read`を`definePermissions`で宣言してください。既存のセッションや、Coreの`AgentAuth`での権限確認機能を利用して、チャットを行ってください。MCPの中間処理では、ツールの名前を一覧で表示するのではなく、同じ検索結果を`mcp.handle(request, { context, permissions })`に渡します。サービス内で、場所の所有権に関するチェックを行ってください。オプションの[Auth パッケージ](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp)は、個人用のトークンを処理することができます。また、OAuthも利用可能です。

## 呼び出し元が参照できる範囲を確認する

空のグロースポイントは、ツールが発見されるのを防ぎ、直接の呼び出しも阻止します。公開されているフィールドのみを返します。見積もりには実行とは別に [プレビュー権限](tools.md#ask-what-would-change) を許可します。MCP上での保護された書き込みの場合、[ホストは、承認を集めて、それを受け入れなければなりません。](../../sdk/typescript/mcp/README.md#host-approval)が必要です。
