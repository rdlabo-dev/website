---
title: "Agent Inside 文档"
sourceRevision: 0b0fdfbea9a62196e9578c9322d69204d2f98d8ed285033c42c29360bf25a021
---

## 快速入门

只需定义一次 `tables` 来回答“今晚有四人桌吗？”，就能在应用、聊天和 MCP 中使用。

- [TypeScript 入门](typescript/README.md)
- [Python 入门](python/README.md)

## 指南

- 工具 — 复用现有函数并控制访问
  - [TypeScript](typescript/tools.md)
  - [Python](python/tools.md)
- 智能体 — 为应用添加聊天功能
  - [TypeScript](typescript/agent.md)
  - [Python](python/agent.md)
- 存储 — 持久化并恢复对话
  - [TypeScript](typescript/storage.md)
  - [Python](python/storage.md)
- 审批 — 让用户在保存前审核变更
  - [TypeScript](typescript/approval.md)
  - [Python](python/approval.md)
- MCP 身份验证与授权 — 识别用户并检查预订访问权限
  - [TypeScript](typescript/authorization.md)
  - [Python](python/authorization.md)

## API 参考

### Core

- 工具
  - [TypeScript](reference/typescript-tools.md)
  - [Python](reference/python-tools.md)
- 智能体
  - [TypeScript](reference/typescript-agent.md)
  - [Python](reference/python-agent.md)
- 存储
  - [TypeScript](reference/typescript-storage.md)
  - [Python](reference/python-storage.md)
- 审批
  - [TypeScript](reference/typescript-approval.md)
  - [Python](reference/python-approval.md)
- 输入与输出
  - [TypeScript](reference/typescript-inputs.md)
  - [Python](reference/python-inputs.md)
- 模型与审核器
  - [TypeScript](reference/typescript-models.md)
  - [Python](reference/python-models.md)
- [错误](reference/errors.md#when-a-turn-stops)
- [上下文与限制](reference/context.md)
- [日志记录](reference/logging.md)

### MCP

- 创建服务器并注册工具
  - [TypeScript](reference/typescript-mcp.md)
  - [Python](reference/python-mcp.md)
- 配置 OAuth
  - [TypeScript](typescript/authorization.md#protect-the-mcp-server-with-oauth)
  - [Python](python/authorization.md#protect-the-mcp-server-with-oauth)

### HTTP

- [HTTP 协议](reference/http.md)

### 适配器

- 模型提供商
  - [TypeScript](reference/typescript-model-providers.md)
  - [Python](reference/python-model-providers.md)
- 存储适配器
  - [TypeScript](reference/typescript-storage-adapters.md)
  - [Python](reference/python-storage-adapters.md)

### SDK 参考

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

## 示例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- 预订
  - [TypeScript](../examples/typescript/booking.mts)
  - [Python](../examples/python/booking.py)
- MCP 服务器与客户端
  - [TypeScript](examples/typescript-mcp.md)
  - [Python](examples/python-mcp.md)
- [从浏览器聊天](examples/http.md)
- 存储
  - SQLite
    - [TypeScript](examples/typescript-storage.md)
    - [Python](examples/python-storage.md)
  - [Redis 和 Valkey](../examples/storage/README.md#redis-and-valkey)
  - [Cloudflare Durable Objects](../examples/storage/README.md#cloudflare-durable-objects)
- [NestJS 与 PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 基本概念

- [我为什么开发 Agent Inside](concepts/motivation.md)
- [一个工具，三种用法](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [标准](concepts/standards.md)
- [基准测试](concepts/benchmarks.md)

## 迁移指南

- [迁移已保存的线程](migration.md)
- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## 支持范围

- TypeScript
  - SDK 以 ES 模块（ESM）形式发布。
  - 运行智能体需要 WebAssembly。
- Python
  - 标准 CPython 3.12 或更高版本
  - 预编译 wheel 包
    - Linux，glibc 2.17 或更高版本（x86-64 或 arm64）
    - macOS 11 或更高版本（arm64）
    - Windows (x86-64)
