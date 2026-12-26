---
title: "TypeScript クイックスタート"
sourceRevision: "7e177a658db71d3dcfed5bdb81b735f3a045506b67c3805275d2f2a247858c27"
---

「今夜 4 人で入れますか？」に答える `tables` を一度定義し、アプリ、チャット、MCP で使います。

## インストール

<!-- text=readme-dependencies -->
Agent Inside と Zod をインストールします。

```sh id=quickstart-install-core
npm install @agent-inside/core zod
```

## ツールを定義する

`tool()` で `tables` を定義します。指定した人数で今夜予約できる時間を返す関数です。

```ts id=quickstart-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

## ツールを使う
### 1. ツールを直接呼び出す

`tables` で 4 人が予約できる時間を調べます。

```ts id=quickstart-call-tables
const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

### 2. チャットでツールを使う

OpenAI モデルと `tables` を `createAgent()` に渡し、チャットで同じ質問をします。モデルの呼び出しにプロバイダーの料金が発生する場合があります。

```sh id=quickstart-install-openai
npm install @ai-sdk/openai
```

[OpenAI の API キーを作成](https://platform.openai.com/api-keys)し、環境変数 `OPENAI_API_KEY` を設定します。

```sh
export OPENAI_API_KEY='your-api-key'
```

<!-- text=readme-api-key -->
`openai()` 関数が自動でこの変数からキーを読み取ります。

```ts id=quickstart-chat
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { tables } })
const reply = await agent.run('Can you seat four tonight?', { storage })
if (reply.status === 'completed') {
  console.log(reply.output)
}
```

応答例

> 19 時と 20 時に空席があります。

### 3. MCP でツールを公開する

`tables` を `createMcpServer()` に渡すと、MCP 対応の外部 AI アプリから空席を確認できます。サーバーにモデルや API キーは不要です。

```sh id=quickstart-install-mcp
npm install @agent-inside/mcp
```

```ts id=quickstart-mcp-server
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

<!-- text=readme-serve-mcp -->
`request => server.handle(request)` ハンドラーを `/mcp` にマウントします。[MCP クライアントからツールを呼び出し](../examples/typescript-mcp.md#call-the-tool)、4 人の場合に `19:00` と `20:00` が返ることを確認します。

## まとめ

アプリ、チャットエージェント、MCP サーバーが同じ `tables` 関数を呼び出します。空席判定のルールが変わっても更新箇所は 1 つです。

### さらに詳しく

| 目的 | ガイド |
| --- | --- |
| 既存の関数を再利用し、ユーザーごとにアクセスを制御する | [ツール](tools.md) |
| アプリに AI チャットを追加する | [エージェント](agent.md) |
| 会話履歴と実行状態をデータベースに保存する | [ストレージ](storage.md) |
| ツールを実行する前に承認を求める | [承認](approval.md) |
| MCP サーバーへのアクセスを制御する | [MCP の認証と認可](authorization.md) |
