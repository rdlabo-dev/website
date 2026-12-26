---
title: "一个工具，三种用法"
sourceRevision: 01f5f567163a18010a7f12fe48b0a9d1d87a6c5d47e1c4c1cbeb55dc3cc3b780
---

预订服务根据营业时间、人数和已有预订查找空桌。聊天和 MCP 如何遵循同样的规则？

## 可共享的内容

定义 `tables` 工具查询什么、接受哪些人数以及返回什么。对于四位客人，无论谁调用工具，预订服务都会按相同规则查找四人位。

## 谁提供参数？

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Booking service"]
```

| 调用者 | 如何提供 `guests` | 何时查询 |
| --- | --- | --- |
| 应用 | 代码传入表单中的人数 | 代码调用 `tables` 时 |
| 应用内聊天 | 模型从“今晚有四人桌吗？”中提取 `4` | [Agent Harness](agent-loop.md) 接受拟议调用时 |
| MCP | 客户端发送 `{"guests": 4}` | 服务器收到获授权的工具调用时 |

## 工具执行变更时

假设预订从两人改为四人后，总价从 100 美元涨到 200 美元。各界面可共用同一套逻辑计算新价格并按获批条件更新预订。

表单可在确认页显示提案，聊天可在对话中显示。使用 MCP 时由宿主询问用户。只需在工具上定义一次审批要求，用户做决定前，无论使用哪个界面，预订都保持不变。

## 应用负责的事项

对于个人预订，应用识别调用者并检查其是否有权访问目标预订。工具控制返回的字段。应用还负责托管和[保护](../README.md#mcp) MCP 端点。

- [TypeScript 工具](../typescript/tools.md)
- [Python 工具](../python/tools.md)
