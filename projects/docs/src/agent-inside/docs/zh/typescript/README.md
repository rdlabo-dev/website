---
title: TypeScript
sourceRevision: 6f886fa06ab1433bba1f71b09c161220d8316bb978338d7e4bc3106db301e8e0
---

先询问四人桌，再直接更改人数，无需重复整个问题。

[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，选择 **TypeScript** 和 **模拟模型**。选择 **5 位** 后，您会看到只剩晚上 8 点的时段可用。无需安装，也无需 API 密钥。

## 查询空位

```sh
npm install @agent-inside/core 'zod@^4.5.4'
```

可以复用已有的[模型连接](providers/README.md)。使用 [AI SDK](providers/README.md#ai-sdk) 时，设置 `const model = aiSdk(languageModel)`，保留原来的 `createAgent` 和工具。

要用单个文件试运行整个对话，请使用 Node.js 22.19+ 并将以下内容保存为 `first.mjs`。在服务器上设置 `OPENROUTER_API_KEY` 和 `OPENROUTER_MODEL`。选择支持强制选择函数和 `parallel_tool_calls` 的 Chat Completions 模型。运行 `node first.mjs`。**这会发起付费请求**，包括审核调用。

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

四人可选 19 点或 20 点，六人只有 20 点。措辞可能不同。将 `guests <= 4` 改为 `guests <= 6` 后，两组可选的时间相同。

再问“明天六人呢？”。确认回答说明只知道今晚的空位，不对明天的情况作出判断。[审核流程](../architecture.md#the-turn-loop)

## 集成到应用

用 [限定在调用者权限范围内的查询](http.md#pass-private-context-to-a-read) 替换示例场所。请保护 [每位顾客的对话](conversations.md) 的隐私。要让外部助手查询相同时段，请 [通过 MCP 提供查询](mcp.md)。

查询不会保留餐桌。要修改预订，请 [请求审批](confirmation.md)。
