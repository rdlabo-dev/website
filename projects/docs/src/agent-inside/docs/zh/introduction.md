---
title: "简介"
sourceRevision: "e75d2e9ab002356126e174d5663328f111078e20485d15743902861ce3f6fc1b"
---

**你的应用已具备 AI 智能体所需的一切。**

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

Agent Inside 将现有函数转化为 AI 智能体的工具。你可以复用已有的业务逻辑和权限，为应用添加 AI 聊天功能和 MCP 服务器。

> 这个仓库始于 2018 年的 [Serverless NestJS](examples/typescript/serverless-nestjs/) 项目，2026 年起用于开发 Agent Inside。

## 定义一次，三种用法

同一函数 `tables` 可用于**应用**、**聊天**和 **MCP**。只有聊天示例需要配置 `model`。

> 在 0.6.1 版本中，直接查询时请省略 `storage`，聊天时仍需保留。

### TypeScript

**1. 在应用中直接调用 `tables`**

<!-- quickstart js -->

```js
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. 让聊天智能体调用 `tables`**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?', { storage })
```

**3. 通过 MCP 服务器公开 `tables`**

```js
import { createMcpServer } from '@agent-inside/mcp'

const mcp = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[TypeScript 快速入门](docs/typescript/README.md)

### Python

**1. 在应用中直接调用 `tables`**

<!-- quickstart python -->

```python
from agent_inside import memory_storage, tool

storage = memory_storage()

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4, storage=storage)))  # 19:00, 20:00
```

**2. 让聊天智能体调用 `tables`**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?", storage=storage)
```

**3. 通过 MCP 服务器公开 `tables`**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Python 快速入门](docs/python/README.md)

要进行变更，请[定义变更操作](docs/typescript/approval.md)。如果审批前条款发生变化，Agent Inside 会再次请求审批。无需 API 密钥即可[在 Playground 中试用重新审批](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。

## 为什么选择 Agent Inside？

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| 智能体循环 | ✅ | — | ✅ | ✅ |
| 实时文本流式传输 | ✅ | — | ✅ | ✅ |
| MCP 支持 | 客户端 | 客户端和服务器 | 客户端和服务器 | 服务器 |
| 聊天和 MCP 共用工具授权 | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| 在聊天调用工具前由模型审核意图 | — | — | — | ✅ |
| 内置工具审批 | [聊天](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | 聊天 | 表单、聊天、MCP |
| 预览变化后重新审批 | — | — | — | ✅ |
| 许可证 | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **注意：** MCP SDK 的部分贡献仍采用 MIT 许可证。在生产环境中使用 Mastra 的细粒度授权（FGA）需要 Enterprise Edition（EE）许可证。

## 单轮交互的流程

聊天时，模型每次提出一个步骤。[共享的 Rust 运行时](runtime/BOUNDARIES.md)决定何时审核、重试或暂停以等待审批，SDK 则负责检查权限并执行工具。MCP 客户端运行自己的循环。

```mermaid
flowchart TD
    Start[User request and authorized tools] --> Model[Generate next step]
    Model -->|Reply| Reply[Validate and reply]
    Model -->|Tool call| Review[Validate arguments and review]
    Review -->|Rejected| Model
    Review -->|Read| Read[Run tool and add evidence] --> Model
    Review -->|Change| Offer[Show a new preview for approval]
    Offer -->|Approved| Check{Terms unchanged?}
    Check -->|No| Offer
    Check -->|Yes| Commit[Commit and save receipt]
```

了解[Agent Harness 如何审核一轮交互](docs/concepts/agent-loop.md)、[如何获取审批](docs/typescript/approval.md)以及[如何在响应丢失后恢复](docs/reference/errors.md#when-the-outcome-is-unknown)。
