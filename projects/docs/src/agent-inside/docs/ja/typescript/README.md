---
title: TypeScript
sourceRevision: 6f886fa06ab1433bba1f71b09c161220d8316bb978338d7e4bc3106db301e8e0
---

4 人分の空席を尋ねた後、質問全体を繰り返さずに人数を変えてみます。

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) で **TypeScript** と **モックモデル** を選びます。**5 人** を選ぶと、空席のある時間が 20 時だけに絞られます。インストールも API キーも不要です。

## 空席を問い合わせる

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

既存の[モデル接続](providers/README.md)も使えます。[AI SDK](providers/README.md#ai-sdk) なら `const model = aiSdk(languageModel)` とし、`createAgent` とツールはそのまま使います。

Node.js 22.19+ · Chat Completions

サーバーで `OPENROUTER_API_KEY` と `OPENROUTER_MODEL` を設定し、関数を指定でき、`parallel_tool_calls` に対応するモデルを選びます。**生成とレビューの両方に料金がかかります。**

保存先: `first.mjs` → `node first.mjs`

```js
import { ToolKind, createAgent, tool } from '@agent-inside/core';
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

const venue = {
  findTables(guests = 2) {
    if (guests > 6) return [];
    return guests <= 4 ? ['7 pm', '8 pm'] : ['8 pm'];
  },
};

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    enabled: true,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => venue.findTables(guests),
  }),
};

const chat = createAgent({ model, tools }).startThread();
for (const question of ['A table for four tonight?', 'For six?']) {
  const turn = await chat.run(question);
  if (turn.finishReason !== 'completed') throw new Error(turn.finishReason);
  console.log(turn.text); // “7 or 8 pm” then “Only 8 pm”
}
```

4 人なら 19 時か 20 時、6 人なら 20 時だけです。回答の表現は変わります。`guests <= 4` を `guests <= 6` に変えると、どちらも同じ時間を選べます。

次に「明日 6 人なら？」と尋ね、今夜の空席しか分からないと説明し、明日の空席を断定しないことを確認します。[レビューの仕組み](../architecture.md#the-turn-loop)

## アプリに組み込む

例を[呼び出し元の権限に応じた検索](http.md#pass-private-context-to-a-read)に替え、[会話](conversations.md)は利用者ごとに分けます。外部アシスタントにも [MCP](mcp.md) で検索を提供できます。

検索では席は確保されません。予約の変更には[承認を求めてください](confirmation.md)。
