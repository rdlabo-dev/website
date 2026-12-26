---
title: "TypeScript MCP クライアントとサーバー"
sourceRevision: "9cd5444b3a44bd7cee95aa9d42ea764722ee65f1816d55f3f025e1aaffb5018c"
---

## ローカルサーバーを起動する

[クイックスタート](../typescript/README.md#3-expose-the-tool-over-mcp)で定義した `tables` 関数をローカル MCP サーバーで公開し、クライアントから直接呼び出します。モデルや API キーは不要です。

クイックスタートで `server` を作成済みなら[ローカルリクエストの受け付け](#accept-local-requests)に進みます。新しいファイルから始める場合は以下のパッケージとコードを使います。

```sh
npm install @agent-inside/core @agent-inside/mcp zod
```

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

### ローカルリクエストを受け付ける

Node.js で HTTP リクエストを受け取るため `@hono/node-server` をインストールします。

```sh
npm install @hono/node-server
```

```ts
import { serve } from '@hono/node-server'

serve({ hostname: '127.0.0.1', port: 8000, fetch: request => server.handle(request) })
```

ファイルを `server.ts` として保存します。TypeScript を直接実行できるバージョンの Node.js で `node server.ts` を実行します。サーバーはローカルのポート 8000 で待ち受けます。

## ツールを呼び出す

`http://127.0.0.1:8000/mcp` に Streamable HTTP 対応の MCP クライアントで接続します。`tools/list` に `tables` が含まれることを確認し、`tools/call` で次の入力を試します。

| 引数 | 予約可能な時間 |
| --- | --- |
| `{"guests": 4}` | `["19:00", "20:00"]` |
| `{"guests": 6}` | `["20:00"]` |
| `{"guests": 7}` | `[]` |

表は予約可能な時間の配列を示しています。クライアントで `{ "result": [...] }` のような応答が表示されたら `result` フィールドを確認してください。

非公開のデータではリクエストごとに[アクセス権を確認](../typescript/tools.md#3-control-access-with-enabled)します。

## 既存のサーバーにツールを追加する

すでに MCP サーバーを運用している場合は、接続を開く前に `server.register()` に既存の `McpServer` インスタンス（ここでは `existingMcpServer`）を渡して呼び出します。認証、レート制限、オリジンの確認、リソース、プロンプトはホストが管理します。

```ts
server.register(existingMcpServer)
```

認可の範囲ごとにツールを登録します。登録時に公開するツールが決まり、呼び出しごとに権限を再確認します。範囲が変わったら再登録します。ホスト標準のツールと重複しない名前を選びます。アクションのストレージファクトリーにも同じ信頼済みコンテキストが渡されます。

## リクエストを認証する

非公開サーバーでは [OAuth を設定して呼び出し元を検証](../typescript/authorization.md#protect-the-mcp-server-with-oauth)し、予約サービスで所有者を確認します。

## ホストで変更を承認する

[承認が必要なツール](../typescript/approval.md#request-approval-over-mcp)では、確認画面を開く前にホストが対象ユーザーと予約について次の値を記録します。

| 記録する値 | 応答が届かない場合の使い方 |
| --- | --- |
| `toolId` とサーバーの `version` | 元のツール契約で操作を復元する |
| `threadId` | ユーザーと予約に範囲を限定したストレージから元の操作を取得する |
| `actionId` | 実行結果をユーザーに表示した提案と照合する |

### 受け取れなかった応答を復元する

`tools/call` を再送すると同じ予約に別の提案が作られるおそれがあります。ユーザー本人と予約へのアクセス権を再確認し、記録したスレッド ID で元の操作を復元します。

- 承認待ちなら[最新の提案を開いて判断を求めます](../typescript/approval.md#request-approval-again-when-the-terms-change)。
- 実行済みなら提案 ID を照合して対応する処理記録を表示します。
- 結果が不明な場合や ID が異なる場合は再試行を控え、元の提案 ID で予約サービスに問い合わせます。

[MCP サーバーのプロパティとアクセス規則](../reference/typescript-mcp.md)
