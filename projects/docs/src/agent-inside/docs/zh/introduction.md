---
title: "简介"
sourceRevision: d33ff1925ce32d9ed43e9d256a781277f688292e48529827305fb67c5062e3e1
---

**内置于应用中的 AI 智能体。**

用户可以用自己的话操作熟悉的应用。他们可以查看哪些内容将发生变化，再决定是否继续。

Agent Inside 是一个适用于 TypeScript 和 Python 的 AI 智能体框架。只需将现有函数定义为工具一次，就能在应用内聊天和 MCP 服务器之间共用业务逻辑和权限。

[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> 这个仓库始于 2018 年的 [Serverless NestJS](examples/typescript/serverless-nestjs/) 项目，2026 年起用于开发 Agent Inside。

## 为什么选择 Agent Inside？

| TypeScript 功能 | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | **Agent Inside** |
| --- | :---: | :---: | :---: |
| 智能体循环 | ✅ | — | ✅ |
| MCP 服务器 | — | ✅ | ✅ |
| 聊天中的人工审批 | ✅ | — | ✅ |
| 聊天中调用本地工具前由模型审核 | — | — | ✅ |
| 聊天与 MCP 共用权限 | — | — | ✅ |
| 根据变更操作预览提供只读工具 | — | — | ✅ |
| 预览变化时重新请求审批 | — | — | ✅ |
| MCP 客户端 | ✅ | ✅ | — |
| 实时文本流式输出 | ✅ | — | — |

✅ 由 SDK 或官方包提供 · — 由应用或第三方库提供

AI SDK 和 MCP SDK 可帮助你构建 AI 智能体和 MCP 服务器。Agent Inside 专为将 AI 智能体集成到现有应用中而设计。

**“四个人要多少钱？”**\
**“把我的预订改成四人。”**

这两句话都会得到 `{ guests: 4 }`，但只有一句要求修改预订。

在聊天中，Agent Inside 会在执行工具调用之前对照对话内容审核调用。如果只是询价，预订人数仍为两人。如果要求修改预订，系统会显示四人的价格并等待批准。如果确认前价格发生变化，系统会再次请求审批。

你可以专注于工具本身的功能。

## 定义一次，三种用法

无需 API 密钥即可[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)。在 **Restaurant** 中选择 **5 位**，查看可用时段如何变化。切换到 **MCP**，查看同一个工具的输入和输出。

### TypeScript

```js
import { tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});

export const tools = { tables };
```

**直接调用**

```js
await tools.tables({ guests: 4 });
```

**让智能体调用**

```js
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools });
await agent.run('A table for four tonight?');
```

**通过 MCP 公开**

```js
import { createMcpServer } from '@agent-inside/mcp';

export const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
```

[TypeScript 快速入门](docs/typescript/README.md)

### Python

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)

tools = [tables]
```

**直接调用**

```python
tables(4)
```

**让智能体调用**

```python
from agent_inside import Agent

agent = Agent(model, tools=tools)
await agent.run("A table for four tonight?")
```

**通过 MCP 公开**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1.0.0", tools=tools, allowed_hosts=["booking.example.com"],
)
```

[Python 快速入门](docs/python/README.md)
