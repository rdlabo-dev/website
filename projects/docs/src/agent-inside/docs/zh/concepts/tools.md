---
title: "一个工具，三种用法"
sourceRevision: 9399149974888e76eeb860a720ce6ab7ee0d09ea06523b242fb566f31bdc8734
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

应用只需定义一次预订操作，即可在表单、聊天和 MCP 中复用。
示例中的操作名为 [`updateBooking`](../typescript/approval.md#define-an-action)（TypeScript）和 [`update_booking`](../python/approval.md#define-an-action)（Python）。
带预览的变更操作默认请求审批，作为函数调用时也一样。

要使用[线程审批](../guides/approval.md)，先用编辑后的值调用同一函数，再传入客人的决定调用一次。表单无需模型。

## 哪些逻辑仍由应用负责？

只需在服务中修改一次座位安排规则，三个调用方就都能获得最新的空桌信息。

对于私有预订，应用负责识别调用者，并提供仅能访问该预订的服务。工具控制返回哪些字段。应用仍需挂载并[保护 MCP 端点](../guides/authorization.md)。

[TypeScript 工具 API](../typescript/tools.md) · [Python 工具 API](../python/tools.md)
