---
title: SDK 差异
sourceRevision: 772a078a2d0a4af11c9c4325bc7d19c971176b6945f082268c5bd7e5c26572a6
---

[TypeScript API](typescript/reference.md) 定义智能体和线程共用的操作。[Python API](python/reference.md) 对 `createAgent(...)` 使用 `Agent(...)`，对 `run_streamed` 等方法采用蛇形命名。生成 API 时会检查两组方法、`tool` 和 `ToolKind`。

两个 SDK 都能查询可用时段，也都能要求先审批再写入。请根据应用和存储方式选择合适的语言版本。

| 任务 | TypeScript | Python |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 共享查询 | 复用 Core 读取工具 | 使用 `mcp` 扩展复用带类型的读取工具。 |
| 审核相关读取操作 | Core 可根据提供的读取工具推导 [字段摘要](typescript/tools.md#reviewing-related-reads) | Chat Completions 内置审核器使用从 [带类型的函数](python/tools.md#validate-a-read-result) 得到的相同摘要。 |
| 解析相对日期 | 在 [运行指令](typescript/tools.md#dates-in-portable-tools) 中传入场所的营业日期。 | 在 [运行指令](python/tools.md#dates-in-portable-tools) 中传入相同信息。 |
| 限制访问 | 通过可信上下文设置工具上的 `enabled`。 | 通过可信上下文设置工具上的 `enabled`。 |
| 通过 MCP 写入 | 受保护的操作会消耗宿主的批准记录 | 通过宿主提供的操作和日志公开 [带版本的操作](python/mcp.md#offer-a-change)。 |
| 预览变更 | 只为聊天提供 `preview`。将独立估价注册为读取工具。 | 为聊天提供 [`preview`](python/tools.md#preview-a-change)。将独立估价注册为读取工具。 |
| 审批与恢复 | 使用带版本的执行机制、加锁的存储和业务回执 | 使用 `contract_version`、稳定的操作 ID 和原始日志 |
| 继续对话 | 使用线程 | 在限定作用域的存储中按 ID [创建或恢复线程](python/conversations.md)。 |
| 渲染回答 | 传入输出模式 | 传入 [返回类型](python/api.md#structured-answers) 并使用 `result.output`。 |
| 限制结果 | `toModelOutput`, `paginate` | 使用 `@tool(kind=ToolKind.READ)` [选择字段并分页](python/tools.md#select-public-fields)。 |
| 起草修改 | `ToolKind.Proposal` | [注册提案](python/tools.md#draft-a-change)。 |
| 取消待处理的变更 | 拒绝中断请求 | 使用 `approved=False` [拒绝中断请求](python/conversations.md#resume-an-action)。 |
| 为界面提供数据 | Fetch 请求和响应 | [Starlette 的 JSON 或 SSE 响应](python/api.md#agenthandle)。 |
| 扩展 MCP | 服务器选项和目录 | [官方 SDK 处理程序](python/mcp.md#resources-and-prompts)。 |

TypeScript 使用 Standard Schema，支持应用特有的请求准备逻辑。Python 接受[支持的注解](python/tools.md#define-inputs)，并将自定义 HTTP 解析交给框架。Python 恢复读取时会重新处理问题，可能重复读取和推理。写入恢复使用业务日志。各语言版本的线程存储和游标不能通用。

待处理操作应继续使用原来的语言版本和存储。两个版本都不提供跨宿主数据库和外部服务的事务。

两个 SDK 都使用相同的[审批测试数据](../test/fixtures/tool-contract/approval.v1.json)验证[共享工具约定](tool-contract.md)。各 SDK 的存储要求请参阅 [TypeScript](typescript/confirmation.md) 和 [Python](python/confirmation.md) 指南。
