---
title: "Agent Inside 开发指南"
sourceRevision: 7a9be0cc97c8563ee072e6a5e30cd41ea0d888641d20ba2df791c85ed2df603d
---

本指南介绍 0.3 版 API。先从现有的查询功能入手，在应用、聊天或 MCP 中复用它。

[打开 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，在 **Restaurant** 中选择 **5 位**。此时只剩晚上 8 点有空位。切换到 **MCP**，查看该工具公开了哪些输入和输出。

## 按语言查阅指南

| 任务 | TypeScript | Python |
| --- | --- | --- |
| 计算价格 | [快速入门](typescript/README.md) | [快速入门](python/README.md) |
| 提问 | [聊天](typescript/README.md#ask-in-chat) | [聊天](python/README.md#ask-in-chat) |
| 预览并批准变更 | [预订示例](typescript/drafts.md) | [预订示例](python/drafts.md) |
| 从 0.2 升级 | [迁移指南](typescript/migration.md) | [迁移指南](python/migration.md) |

## 模型与结构化输出

在 [TypeScript](typescript/models.md) 或 [Python](python/models.md) 中选择模型、发送文件或请求带类型的回复。

## MCP 与授权

在 [TypeScript](typescript/mcp.md) 或 [Python](python/mcp.md) 中公开选定的工具并验证调用者身份。

## 继续对话

根据需求[选择对话的生命周期](concepts/agent-loop.md#choose-a-conversation-lifetime)，可以只处理一次请求、沿用应用中的历史记录，或在多个实例间共享线程。

## 基本概念

- [工具](concepts/tools.md)：调用者可以查看哪些内容、执行哪些操作？
- [智能体循环](concepts/agent-loop.md)：问题如何转化为工具调用？
- [审批](concepts/approval.md)：客人同意了哪些条款？
- [恢复](concepts/recovery.md)：响应丢失时，如何判断预订是否已更改？
