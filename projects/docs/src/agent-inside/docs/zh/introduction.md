---
title: "简介"
sourceRevision: b3f2d2ec75dc091371f0c62a5af2099e8552a832e6bf39102e58852682afbe29
---

**内置于应用中的 AI 智能体。**

用户可以用自己的话操作熟悉的应用。他们可以查看哪些内容将发生变化，再决定是否继续。

Agent Inside 是一个适用于 TypeScript 和 Python 的 AI 智能体库。只需将现有函数定义为工具一次，就能在应用内聊天和 MCP 服务器之间共用业务逻辑和权限。

[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> 这个仓库始于 2018 年的 [Serverless NestJS](examples/typescript/serverless-nestjs/) 项目，2026 年起用于开发 Agent Inside。

## 为什么选择 Agent Inside？

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| 智能体循环 | ✅ | — | ✅ | ✅ |
| 实时文本流式传输 | ✅ | — | ✅ | — |
| MCP 支持 | 客户端 | 客户端和服务器 | 客户端和服务器 | 服务器 |
| 聊天和 MCP 共用工具授权 | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| 在聊天调用工具前由模型审核意图 | — | — | — | ✅ |
| 内置工具审批 | [聊天](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | 聊天 | 表单、聊天、MCP |
| 预览变化后重新审批 | — | — | — | ✅ |
| 许可证 | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **注意：** MCP SDK 的部分贡献仍采用 MIT 许可证。在生产环境中使用 Mastra 的细粒度授权（FGA）需要 Enterprise Edition（EE）许可证。

应用定义业务逻辑，Agent Inside 负责管理智能体。

以餐厅预订应用为例。

“四个人要多少钱？”\
“把我的预订改成四人。”

两个请求都可能生成 `{ guests: 4 }`。请注册一个用于询价的读取工具和一个用于修改预订的变更操作。两者共用同一个计价函数。在聊天中，Agent Inside 会对照对话内容审核拟议的工具调用。默认情况下，变更操作会等到获批后才修改预订。

客人批准 200 美元的报价后，Agent Inside 会要求应用再次预览变更。如果应用此时报价 220 美元，Agent Inside 会保留原预订，要求[重新审批](docs/guides/approval.md)。
无需 API 密钥即可[试用预订变更](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。选择**批准**来模拟价格变化。只有选择**批准 $220** 才会更新演示预订。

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
