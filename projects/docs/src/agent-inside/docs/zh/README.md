---
title: "Agent Inside 文档"
sourceRevision: 4f5e7c4feb6098828d18e4af510b5a8128229cd8a6745a209dd1fba1c78e385f
---

## 基本概念

- [设计初衷](concepts/motivation.md)
- [一个工具，三种用法](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [标准](concepts/standards.md)
- [基准测试](concepts/benchmarks.md)

<a id="shared-guides"></a>

## 共享指南

- [上下文与历史记录](guides/context.md)
  - [分页](guides/context.md#paging)
  - [跟踪调用](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[审批](guides/approval.md)
- [恢复](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[通过 HTTP 聊天](guides/http.md)
- [MCP 授权](guides/authorization.md)

<a id="guides-by-language"></a>
<a id="api"></a>
<a id="models-and-structured-output"></a>

<a id="sdk-guides"></a>

## TypeScript

- [工具](typescript/README.md)
- [智能体](typescript/agent.md)
- [模型](typescript/models.md)
- [输入与输出](typescript/inputs.md)
- [审批](typescript/approval.md)
- [MCP 服务器](typescript/mcp.md)

## Python

- [工具](python/README.md)
- [智能体](python/agent.md)
- [模型](python/models.md)
- [输入与输出](python/inputs.md)
- [审批](python/approval.md)
- [MCP 服务器](python/mcp.md)

## 示例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [TypeScript 预订示例](../test/booking.ts)
- [Python 预订示例](../test/booking.py)
- [NestJS 与 PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

<a id="sdk-reference"></a>

## API 参考

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## 升级到 0.3

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
