---
title: "Agent Inside 文档"
sourceRevision: b22e1e4cfdf98ff50bce5888fea40911a61fad5c7297d7d73ecc9cf6948e49d5
---

<a id="guides-by-language"></a>
<a id="sdk-guides"></a>
<a id="api"></a>
<a id="typescript"></a>
<a id="python"></a>
<a id="models-and-structured-output"></a>

## 从你的应用入手

| 目标 | 应用提供的内容 | TypeScript | Python |
| --- | --- | --- | --- |
| 修改预订并添加审批 | 无需 API 密钥或数据库 | [快速入门](typescript/README.md) | [快速入门](python/README.md) |
| 定义和调用工具 | 函数、模式和访问权限检查 | [工具](typescript/tools.md) | [工具](python/tools.md) |
| 提问 | 模型及其可用工具 | [智能体](typescript/agent.md) | [智能体](python/agent.md) |
| 连接提供商 | 模型 ID 和服务器端凭据 | [模型](typescript/models.md) | [模型](python/models.md) |
| 附加文件或请求带类型的答复 | 本轮使用的文件或输出模式 | [输入与输出](typescript/inputs.md) | [输入与输出](python/inputs.md) |
| 继续对话 | 限定调用者范围的存储和返回的线程 ID | [线程](typescript/agent.md#thread) | [线程](python/agent.md#thread) |
| 确认变更 | 预览、写入、限定范围的存储和客人的决定 | [审批](typescript/approval.md) | [审批](python/approval.md) |
| 通过 MCP 公开工具 | 已通过身份验证的调用者和获准使用的工具 | [MCP](typescript/mcp.md) | [MCP](python/mcp.md) |

通过[上下文](guides/context.md)传入私有服务和权限。写入后若答复丢失，请在重试前[检查已保存的操作](guides/recovery.md)。

## 基本概念

- [设计初衷](concepts/motivation.md)
- [一个工具，三种用法](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [标准](concepts/standards.md)
- [基准测试](concepts/benchmarks.md)

<a id="shared-guides"></a>

## 指南

- [上下文与历史记录](guides/context.md)
  - [分页](guides/context.md#paging)
  - [跟踪调用](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[审批](guides/approval.md)
- [恢复](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[通过 HTTP 聊天](guides/http.md)
- [MCP 授权](guides/authorization.md)

## 示例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [TypeScript 预订示例](../test/booking.ts)
- [Python 预订示例](../test/booking.py)
- [NestJS 与 PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 运行时支持

- **TypeScript** 示例在 Node.js 24 上测试。
- **Python** 的 wheel 包支持 Linux（glibc 2.17 及以上版本，x86-64 或 arm64）、macOS arm64 和 Windows x86-64 上的标准 CPython 3.12 及以上版本。

<a id="sdk-reference"></a>

## API 参考

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## 迁移

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
