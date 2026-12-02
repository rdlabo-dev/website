---
title: "实时与离线功能"
sourceRevision: "ab96a23cfcd7d0663dd1f46c33da9392b5ff8b062c135aec0d095509a839fc4f"
---
# 实时与离线功能

Durable Object WebSocket 辅助函数和与具体数据表无关的离线副本约定。产品模式、Zod 数据结构和领域策略均保留在应用中。

## 基于 Durable Object 的实时通信

根节点和 `/realtime` 入口点暴露了相同的实时基础功能：

- `configureHibernationAutoResponse()` 配置了一种无需唤醒 JavaScript 的运行时 ping/pong 机制。
- `upgradeHibernationWebSocket()`在接收套接字之前会附加状态。
- `broadcastHibernationWebSockets()`通过由`getWebSockets()`恢复的套接字进行广播。
- `acknowledgeHibernationWebSocketClose()`和`closeHibernationWebSocket()`用于规范关闭处理流程。
- `retryDurableObjectOperation()` 仅会重试标记为 `retryable` 的错误，而不会重试标记为 `overloaded` 的错误。每次尝试时，都会在操作中创建一个新的 stub。
- `invokeDurableObjectFetch()` 保留了 DO 调用时结构化的响应/错误信息。

WebSocket 协议解析器在升级前会验证所提供的子协议。

## 离线副本的接口约定

`@rdlabo/workers-hono-kit/offline`与表格无关。产品架构、Zod 对象、公共列允许列表、架构哈希值以及域策略都保留在应用中。

`defineRestDbMethodConverter()` 将一个纯 REST 方法转换为对应的表格结构。每个表示的表格和列都是必需的，包括可为空或默认的列。当创建方法不拥有自动递增的 `id` 列时，在产品拥有的表格结构中省略该列。

传输辅助函数会将值转换为统一格式：

- `toReplicaIsoDatetime()` → UTC ISO-8601
- `toReplicaDateOnly()` → `YYYY-MM-DD` 或 `null`
- `toTinyIntFlag()`／`fromTinyIntFlag()` → 布尔值与 tinyint 之间的转换
- `replicaNowIso(clock?)` → 可注入的当前时间

日志辅助工具强制执行光标覆盖、保留、变异事务以及重新基线行为。线路兼容性辅助工具允许应用在保持规范的当前指纹的同时，接受明确的先前指纹。

## 下一步

继续访问[测试与运营](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/testing-operations)，或[离线 API](./api-offline.md)以获取转换器与数据导出相关的详细信息。
