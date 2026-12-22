---
title: "Agent Inside"
sourceRevision: 6e5ddff43e0d1c155b948c4ceaff74c3545743d0f909683ae1b7ce1cc30f708d
---

只需定义一次工具，就能在应用中直接调用、在聊天中使用，或通过 MCP 对外提供。[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)。

## 基本概念

[设计初衷](concepts/motivation.md) · [Agent Harness](concepts/agent-loop.md) · [标准](concepts/standards.md) · [基准测试](concepts/benchmarks.md)

## API

| API | TypeScript | Python |
| --- | --- | --- |
| 工具 | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| 智能体 | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP 服务器 | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

## 按语言查阅指南

### 模型与结构化输出

[TypeScript](typescript/models.md) · [Python](python/models.md)

### 审批与恢复

[宿主必须提供的保证](concepts/approval.md) · [恢复](concepts/recovery.md) · [TypeScript](typescript/drafts.md) · [Python](python/drafts.md)

### HTTP

[Fetch 和 ASGI 处理程序](guides/http.md)

### MCP 与授权

[TypeScript 和 Python 中的 OAuth 验证](guides/authorization.md)

## API 参考

[TypeScript](api/README.md) · [Python](api/python.md)

## 示例

[TypeScript 预订示例](../test/booking.ts) · [Python 预订示例](../test/booking.py) · [NestJS 和 PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 升级到 0.3

[TypeScript](typescript/migration.md) · [Python](python/migration.md)
