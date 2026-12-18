---
title: TypeScript
sourceRevision: 633d4d26f6d7b5c0443c14eb67f2cc070c71f7ad8e932d6536cb3e5c0c87c73d
---

先询问四人桌，再直接更改人数，无需重复整个问题。

[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，选择 **TypeScript** 和 **Mock model**。选择 **5 guests** 后，您会看到只剩晚上 8 点的时段可用。无需安装，也无需 API 密钥。

## 查询空位

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

可以复用已有的[模型连接](providers/README.md)。使用 [AI SDK](providers/README.md#ai-sdk) 时，设置 `const model = aiSdk(languageModel)`，保留原来的 `createAgent` 和工具。

Node.js 22.19+ · Chat Completions

在服务器上设置 `OPENROUTER_API_KEY` 和 `OPENROUTER_MODEL`。选择支持强制指定函数和 `parallel_tool_calls` 的模型。**生成和审核都会产生费用。**

保存文件: `first.mjs` → `node first.mjs`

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
  console.log(turn.text); // 先是 19 点或 20 点，然后只有 20 点
}
```

四人可选 19 点或 20 点，六人只有 20 点。措辞可能不同。将 `guests <= 4` 改为 `guests <= 6` 后，两组可选的时间相同。

再问“明天六人呢？”。确认回答说明只知道今晚的空位，不对明天的情况作出判断。[审核流程](../architecture.md#the-turn-loop)

## 集成到应用

改用[按调用者权限限定范围的查询](http.md#pass-private-context-to-a-read)，隔离每位顾客的[对话](conversations.md)，通过 [MCP](mcp.md) 向外部助手提供查询。查询不会保留座位。修改预订时需请求[批准](confirmation.md)。
