---
title: はじめに
---

## チャットと MCP をオフラインで試す

最後に保存した曲は何だったか、音楽アプリの例で調べてみましょう。Node.js 22.19 以降と npm を使います。モデルの応答はスクリプトで制御し、MCP クライアントもローカルで動くため、API キーは不要です。

```sh
git clone --branch v0.2.0 https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
npm ci
node examples/typescript/music.mjs
```

```text
Mia | Chat: Midnight Train | MCP: Midnight Train
Leo | Chat: Paper Planes | MCP: Paper Planes
```

どちらも `lastSaved` を呼び出します。ライブラリはセッションで決まり、ツールはユーザー ID を受け取りません。`examples/typescript/music.mjs` で Mia の曲を変更して再実行すると、Mia の回答だけが変わります。

## 実際のモデルに接続する

自分の Node.js サーバープロジェクトに Core と入力検証用の Zod をインストールします。

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

サーバーで `OPENROUTER_API_KEY` と `OPENROUTER_MODEL` を設定します。呼び出す関数を指定でき、`parallel_tool_calls` に対応するモデルを選びます。以下を `first.mjs` に保存し、`node first.mjs` を実行します。**リクエストには料金がかかります。**

```js
import { createAgent, tool, ToolKind } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';
import { z } from 'zod';

const key = process.env.OPENROUTER_API_KEY;
const id = process.env.OPENROUTER_MODEL;
if (!key || !id) throw new Error('Set OPENROUTER_API_KEY and OPENROUTER_MODEL');
const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: key,
  model: id,
});

const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  execute: ({ sku }) => ({ sku, count: sku === 'red' ? 12 : 0 }),
});

const agent = createAgent({ model, tools: { stock } });
const thread = agent.startThread();

const first = await thread.run('How many bottles of SKU red are in stock?');
if (first.finishReason !== 'completed') throw new Error(first.finishReason);
const next = await thread.run('If we use six of those, how many would remain?');
if (next.finishReason !== 'completed') throw new Error(next.finishReason);
console.log(first.text, next.text);
```

最初の回答は 12 本です。スレッドが本数を記憶しているので、次の質問には残り 6 本と答えます。ツールは読み取り専用なので実在庫は 12 本のままです。ユーザーごとにスレッドを分けてください。

## 関連ガイド

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [承認フロー](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
