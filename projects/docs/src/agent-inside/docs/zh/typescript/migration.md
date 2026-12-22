---
title: "迁移指南 · TypeScript"
sourceRevision: 301c7101fc9b83a536f8ebd15111fd30583db576be2fe16b71686aeff18d46b3
---

## 0.3.0 以来的变更

为每个使用 `preview` 或 `previewInChat` 的变更操作指定稳定的 `id`，例如 `tool({ ...options, id: 'booking.update' })`。读取操作可省略此项。同一个智能体或 MCP 服务器内的所有已指定 ID 都必须唯一。请保留原工具名。

部署之前，请[检查待审批的方案和待处理的写入](../guides/recovery.md#switch-traffic-safely)。如果已存储的方案或已取得执行权的写入缺少原工具 ID，恢复时会返回 `thread_conflict`。重试写入前，请按操作 ID 向原服务核实。

为智能体和 MCP 保留 `reconcile` 和存储。也可以直接调用工具，默认会立即执行。共用的处理程序必须考虑到[直接调用](approval.md#define-an-action)时可能缺少 `revision` 和 `actionId`。

检查智能体和 MCP 变更操作中的模式转换。如果转换原先返回的是类实例，也请改为返回普通 JSON 数据。

## 从 0.2 升级到 0.3

从 0.2 升级前，请先[处理待完成的写入并安全切换存储](../guides/recovery.md#switch-traffic-safely)。

### 更新应用

同时升级[核心 SDK](README.md) 和所有用到的 [MCP 或身份验证包](mcp.md)。已发布的 SDK 包含 Rust 运行时。

从读取工具中移除 `kind: ToolKind.Read`。为公开结果提供 `outputSchema`。用 `agent.thread()` 替换 `agent.startThread()`。让 TypeScript 推断工具映射的类型，以便检查操作参数和所需的存储。使用 NestJS 时，请将 [HTTP 处理程序](../guides/http.md)挂载到现有的已认证路由中。

为 MCP 显式设置 `enabled`。在业务服务中重新核对权限。切换签发方前，请停用旧令牌端点，撤销过时的授权和令牌。新资源必须重新授权。

### 保留 Chat Completions 端点

保留端点 URL、API 密钥和模型 ID。首次运行对话之前，请替换旧连接。

替换 `@agent-inside/core/provider` 中的 `openAICompatible`。安装 `@ai-sdk/openai@4`，从 `@ai-sdk/openai` 导入 `createOpenAI`，并将 `createOpenAI({ baseURL, apiKey }).chat(id)` 作为[模型](models.md)传入。

### 迁移需要审批的写入

在 `tools` 中同时注册变更和读取工具。智能体的每项变更操作都需要预览和回执查询（`reconcile`）。为智能体提供持久化的 `storage` 和契约 `version`。每次变更都必须明确获得[人工批准](../guides/approval.md)。

移除 `kind: ToolKind.Action` 和 `approval`。如果有 `result.interrupt`，请使用 `result.actionId`。将该 ID 作为 `actionId` 传给 `resume`，替换 `interruptId`。在执行和查询回执时，用 `actionId` 替换 `idempotencyKey`。提交时用 `revision` 替换 `expectedVersion`。

[重新打开线程](approval.md#from-a-question-to-a-confirmed-change)以确认或恢复变更。切勿将 0.2 版的决定重放到 0.3 版的操作上。

### 其他变更

| 以往的用法 | 0.3 版的用法 |
| --- | --- |
| 模型选择与独立审核服务 | 默认使用一个模型。用 `reviewer` 覆盖审核配置。若需专门的文本审核模型，请使用 `provider.decisionModel(id)`。参见[模型](models.md#choose-a-separate-reviewer)。 |
| 聊天与恢复分别使用 HTTP 处理程序 | 使用[同一个需要身份验证的端点](../guides/http.md)处理提问、决定和恢复请求。 |
| 单独管理身份验证或个人令牌存储 | 复用宿主已验证的身份或现有 OAuth 签发方。无需管理令牌。 |
| 带类型的回复和附件 | 每轮传入[文件和输出模式](inputs.md#send-an-image)。在应用中设置上传限制。 |
| 长时间持续的对话 | [线程](agent.md#agentthread)保留有限的近期对话，不自动生成摘要。 |
| 自动拆分结果 | 业务服务每次返回一页，并在工具中声明游标。 |
| 独立的跟踪包 | 使用进度回调和报告的 token 用量。不内置导出器。 |
| 框架与部署示例 | [Serverless NestJS](../../examples/typescript/serverless-nestjs/)，以及 [test](../../test) 和 [Playground](../../playground) 中可运行的服务、HTTP、SQL 和 MCP 示例。 |

更早的集成方式请参见 [0.2.0 源码](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)。
