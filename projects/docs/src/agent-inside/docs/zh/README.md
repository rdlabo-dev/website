---
title: "Agent Inside 文档"
sourceRevision: e8ec373e65d25127d98b41e16a57a4b3f3a12c6b98d05b97d275cfcc3c31c6dd
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) · [TypeScript 快速入门](typescript/README.md) · [Python 快速入门](python/README.md)

## 基本概念

[设计初衷](concepts/motivation.md) · [一个工具，三种用法](concepts/tools.md) · [Agent Harness](concepts/agent-loop.md) · [标准](concepts/standards.md) · [基准测试](concepts/benchmarks.md)

## API

| | TypeScript | Python |
| --- | --- | --- |
| 工具 | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| 智能体 | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP 服务器 | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

<a id="guides-by-language"></a>

## 指南

### 模型与结构化输出

- 模型 — [TypeScript](typescript/models.md) · [Python](python/models.md)
- [上下文](guides/context.md)
- 输入与输出 — [TypeScript](typescript/inputs.md) · [Python](python/inputs.md)

### 审批与恢复

- [审批原理](concepts/approval.md) · [TypeScript 实现](typescript/drafts.md) · [Python 实现](python/drafts.md)
- [恢复](concepts/recovery.md)

<a id="http"></a>
<a id="mcp-and-authorization"></a>

### HTTP 与 MCP

[聊天请求与响应](guides/http.md) · [MCP 授权](guides/authorization.md)

## SDK 参考

[TypeScript](api/README.md) · [Python](api/python.md)

## 示例

[TypeScript 预订示例](../test/booking.ts) · [Python 预订示例](../test/booking.py) · [NestJS 与 PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 升级到 0.3

[TypeScript 迁移指南](typescript/migration.md) · [Python 迁移指南](python/migration.md)
