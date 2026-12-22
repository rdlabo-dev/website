---
title: "一个工具，三种用法"
sourceRevision: fa49ad9f95592f6c56e08a1eb93ddc5b2f8b0b158e8c3cc65e2278d27b01d168
---

假设你的预订服务已经能够判断什么时候有空桌。它会考虑营业时间、用餐人数和现有预订。

```ts
await venue.findTables(4)
```

模型需要了解这段代码的哪些信息？操作的用途、可提供的参数以及预期的结果。如何为四位客人安排座位的规则应由 `venue.findTables` 负责。

## 为操作命名

以下是在 TypeScript 中执行公开查询的工具。查询结果仍由服务提供。

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
})

await tables({ guests: 4 })
```

在 Python 中，函数名、文档字符串和注解描述了同一项操作。

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return venue.find_tables(guests)

tables(4)
```

## 谁提供参数？

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| 调用方 | 谁提供 `guests`？ | 何时执行查询？ |
| --- | --- | --- |
| 应用 | 代码传入表单中的用餐人数。 | 代码调用 `tables` 时。 |
| 应用内聊天 | 模型从“有四人桌吗？”推断出 `4`。 | [Harness](agent-loop.md) 接受调用提案时。 |
| MCP | 客户端发送 `{"guests": 4}`。 | 服务器收到已获授权的工具调用时。 |

## 哪些逻辑仍由应用负责？

只需在服务中修改一次座位安排规则，三个调用方就都能获得最新的空桌信息。

对于私有预订，应用负责识别调用者，并提供仅能访问该预订的服务。工具控制返回哪些字段。应用仍需挂载并[保护 MCP 端点](../guides/authorization.md)。

[TypeScript 工具 API](../typescript/README.md) · [Python 工具 API](../python/README.md)
