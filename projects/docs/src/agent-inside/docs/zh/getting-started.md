---
sourceRevision: 5cd580b8eee7b199cad134a2ed11bad21e8da8791adf6cc7004024616eafa0fa
title: 快速入门
---

## 离线试用聊天和 MCP

我上次收藏的是哪首歌？使用 Node.js 22.19 或更高版本和 npm 运行音乐示例。模型按脚本响应，MCP 客户端在本地运行，无需 API 密钥。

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

两种方式都调用 `lastSaved`。会话决定使用哪个曲库，工具不接收用户 ID。修改 `examples/typescript/music.mjs` 中 Mia 的歌曲后重新运行，只有 Mia 的答案会改变。

## 连接在线模型

在自己的 Node.js 服务端项目中安装 Core 和用于验证输入的 Zod。

```sh
npm install @agent-inside/core@0.2.0 'zod@^4.5.4'
```

在服务器上设置 `OPENROUTER_API_KEY` 和 `OPENROUTER_MODEL`。选择支持强制指定函数和 `parallel_tool_calls` 的模型。将代码保存为 `first.mjs` 并运行 `node first.mjs`。**请求会产生费用。**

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

第一次回答有 12 瓶。会话线程记住了数量，因此第二次回答会剩下 6 瓶。工具只读取数据，实际库存仍为 12 瓶。请为每位用户创建独立的线程。

## 延伸阅读

- [MCP](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/sdk/typescript/mcp/README.md)
- [审批流程](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/confirmation.md)
- [Python](https://github.com/rdlabo-dev/agent-inside/blob/v0.2.0/docs/python.md)
