---
title: "一个工具，三种用法"
sourceRevision: 7b0aa4b835e461d0209b7639b1442c9368242692cc293411001eb55a23c00829
---

你的预订服务已经考虑了营业时间、用餐人数和现有预订。如何让聊天和 MCP 也使用同一套规则？

## 为操作命名

`tables` 工具描述查询操作，验证用餐人数，并返回可用时段。查询四人桌时，处理程序在 TypeScript 中调用 `venue.findTables(4)`，在 Python 中调用 `venue.find_tables(4)`。哪些桌位有空仍由你的服务决定。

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

## 如何处理变更？

在表单、聊天或 MCP 中，都可以用同一个 `update` 操作修改预订。
直接调用时，默认会立即执行变更。如果应用已有确认流程，可以使用这种方式。

要使用[线程审批](../guides/approval.md)，请向智能体提交方案，或通过 MCP 公开变更操作。即使没有模型，表单也可以调用 `agent.run(proposal)`。

## 哪些逻辑仍由应用负责？

只需在服务中修改一次座位安排规则，三个调用方就都能获得最新的空桌信息。

对于私有预订，应用负责识别调用者，并提供仅能访问该预订的服务。工具控制返回哪些字段。应用仍需挂载并[保护 MCP 端点](../guides/authorization.md)。

[TypeScript 工具 API](../typescript/README.md) · [Python 工具 API](../python/README.md)
