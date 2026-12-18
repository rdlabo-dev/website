---
title: "示例"
sourceRevision: cb4ad985cbba2a16714e2f76f92be962dbca97acae6f265c96d20a9336302df9
---

打开 [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，选择 **TypeScript** 和 **Mock model**。无需 API 密钥。

**Restaurant** 会自动查询四人桌的可用时段。选择 **5 guests**，在 **Inspector → Model** 中比较两次调用。`guests` 参数从 4 变为 5，只剩晚上 8 点的时段可用。

在 **Inventory** 中比较 **Red**（12）、**Blue**（8）和 **Rosé**（0）。

## 比较两次读取

在 **Shared** 中比较 **Stock red**（12 瓶）和 **Shortage red**（距离 20 瓶还差 8 瓶）。两次读取都使用相同的模拟员工权限。从 **Chat** 切换到 **MCP**，比较相同的工具及其公开的输入和输出。选择 **Server setup** 查看服务器如何接收这些工具。JSON 来自构建时的 `tools/list`。请切回 **Chat** 再继续。

## 查看纠正过程

选择 **Walkthrough**。第一个问题询问红色瓶子的数量。**Reviewer** 显示了被驳回的蓝色瓶子查询提案，以及改为查询红色瓶子后的结果。**Events** 显示库存工具只运行了一次。选择 **Reserve**，观察请求如何在保存任何变更前停止。

要在应用中跟踪纠正过程，请[观察一次运行](api.md#observing-a-run)。如需了解完整集成方式，请查看[餐厅应用](restaurant.md)如何在聊天、自有界面和 MCP 之间共享库存查询。

## 将预订示例用于生产环境

在应用中处理预订变更时，请先验证各个环节，再允许写入。

| 环节 | 实现方式 | 上线前检查 |
| --- | --- | --- |
| 身份 | 每次请求都要[解析会话和当前授权](http.md#per-user-tool-permissions)。将服务绑定到所选预订。 | 其他用户无法获取该预订的报价或恢复该操作。只读令牌无法列出或调用该操作。 |
| 确认 | 在界面中展示目标、变更和警告。收到明确决定后，[恢复已保存的命令](confirmation.md)。 | 在点击前修改价格。顾客必须在保存前看到新条件。 |
| 持久化 | 使用[带跨工作进程锁的持久化存储](confirmation.md#storage-and-failure-recovery)。调用服务前先保存认领记录。 | 重启工作进程并重放决定。检查回执和预订版本。 |
| 业务写入 | 在同一个原子操作中检查当前归属和版本、执行变更并保存唯一回执。 | 模拟提交后响应丢失的情况。重试前先[核对回执](confirmation.md#reconcile-an-uncertain-write)。 |

在此流程中，请将 MCP 保持为只读模式。要允许通过 MCP 执行经确认的写入，[宿主必须自行收集并消耗批准记录](../../sdk/typescript/mcp/README.md#host-approval)。聊天中的决定属于原始线程。

## 在本地运行

首先在仓库根目录运行 `npm ci`。

- 运行 `npm run example:mcp`，[使用 MCP 客户端列出并调用库存工具](../../examples/typescript/mcp.mjs)。
- 运行 `npm run example:shared`，[比较聊天和 MCP 的权限](../../examples/typescript/shared.mjs)。
- [连接 NestJS 应用](../../examples/typescript/serverless-nestjs/README.md#inventory-demo)或[在 Workers 上使用 Hono](providers/cloudflare.md#use-the-handler-with-hono)。
