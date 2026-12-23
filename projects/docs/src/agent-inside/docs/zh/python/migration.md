---
title: "迁移指南 · Python"
sourceRevision: 5f8cde6ac1978223b1f6545863f80e02a29eada2c9dfd71ba444f66fc0f170d1
---

## 从 0.5.0 升级

捕获 [`AgentError`](../guides/recovery.md#stopped-turns)（来自 `agent_inside`）。轮次停止时使用 `reason` 和 `limit_reason`。更新 HTTP 和 SSE 客户端，区分 `max_steps` 和 `limit`，读取可选的 `limitReason`，并处理 `error`，取代原来的 `failed` 或空的 500 响应。现在，[JSON 响应](../guides/http.md#http-status-codes)对 `limit` 和 `max_steps` 使用 422 代替 429。请移除针对这些停止情况的自动退避。流式客户端仍会收到错误事件。

在调用和自定义提供商中，用[附件字典](inputs.md#files)替换文件元组。读取方案字段前，使用 `result.status` 缩小 `Result` 联合类型的范围。移除直接构造和 `isinstance(value, Result)` 检查。为每个注册到智能体或 MCP 的工具提供非空白的文档字符串。若使用验证别名，每个输入都应有唯一的字符串。

将 `approve=key` 和 `reject=key` 替换为 `action_id=key, action="approve"` 和 `action_id=key, action="reject"`。将这两个字段与限定范围的存储和上下文一起传给 `agent.run` 或变更操作函数。请重命名变更工具中名为 `action` 的业务参数。用 Pydantic 别名保留传输字段名。

同时更新 [HTTP 客户端](../guides/http.md)和服务器。将 `actionId` 和 `action` 放入请求体发送。旧格式的决策请求体会返回 HTTP 400。现有方案的 ID 和到期时间保持不变。MCP 宿主回调仍返回布尔值。

## 从 0.4.0 升级

将 `agent.thread()` 替换为[智能体调用](agent.md#thread)。创建智能体时移除 `storage`。每次调用（包括 `handle`）都要将存储范围限定为已通过身份验证的用户和对应资源。一次性读取可省略存储。即使是内存中的对话，要继续对话也需要提供存储并保留返回的 `thread_id`。

| v0.4.0 | 当前版本 |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

每次调用都用 await 等待结果。使用 `token_budget` 和 `approval_timeout_ms` 设置单次调用的限制。

追问时使用 SDK 生成的 UUID。如果使用自定义 ID，请通过 SDK 恢复回执或结果不确定的写入，然后不传 ID 开启新对话。在应用中维护与应用自身 ID 的映射。[切换流量前检查现有方案和写入](../guides/recovery.md#switch-traffic-safely)。

检查[存储和下游系统的 ID 限制](../guides/approval.md#upgrading-existing-integrations)。新操作 ID 为不透明字符串，目前长度为 76 个字符。

对于 [HTTP](../guides/http.md)，将三字段决策替换为 `actionId` 和 `action`。读取 `status` 和 `output`，并处理 SSE 的 `error` 事件。在轮次日志过滤器中将 `resume` 替换为 `approve` 和 `reject`。

## 处理结果和故障

将 `finish_reason` 和 `action_status` 替换为 [`result.status`](agent.md#async-run)。答复的状态是 `completed`，写入完成为 `executed`，方案被拒绝为 `rejected`。从 `output` 中读取文本、带类型的答复和公开确认信息。恢复当前没有方案或回执的有效线程时，返回 `None`。

在[轮次日志](../guides/context.md#observing-calls)中查看 token 数量。将 `outcome_unknown` 作为结果处理，重试写入前请检查原服务。

## 直接调用变更操作

智能体现在必须使用模型。将具名表单提案替换为[直接调用变更操作](approval.md#call-an-action-as-a-function)。MCP 审批回调直接接收待处理的结果和可信上下文。请提供限定为该调用者的存储工厂。

函数、表单和 MCP 现在以稳定的工具 ID 存储单个变更操作。升级前，请在旧部署中处理完这些途径的待审批方案，或等待其过期。使用旧部署恢复旧回执。请求其他变更前，先对照原始回执核实结果不确定的写入。对于新的 MCP 方案，请使用服务器版本[通过变更操作恢复](mcp.md#recover-a-lost-reply)。

## 将估价与审批分开

将 `preview_in_chat` 替换为 `preview`。对于价格问题，请注册一个共用计价函数、只返回公开字段的读取工具。单独检查其访问权限。仅当 MCP 客户端应看到该工具时，才将其加入 MCP。

估价遵循正常的读取流程。有可用变更操作时，SDK 在查询后还会审核每条生成的答复，检查是否误称操作已完成。审核器可能漏判。请使用已完成操作的回执来表明变更已保存。

已保存的线程会检查获授权的工具名称。要保留原目录，请使用相同权限将读取工具注册为 `preview_<name>`。含义不变时，保持变更操作的工具 ID 和契约版本不变。

## 读取待审批方案

无论首次提出方案还是条款发生变化，都请检查 `result.status == "pending"`。旧的结束原因 `interrupted` 以及 `result.interrupt` 和 `result.preview` 属性已移除。请直接从结果中读取 `tool_id`、`summary`、`changes`、`warnings` 和 `expires_at`。[显示方案并征求决定](approval.md#confirm-or-decline)。

更新 [JSON 和 SSE 客户端](../guides/http.md#waiting-for-approval)以及日志过滤器以支持 `pending`。HTTP 使用顶层 camelCase 字段。

## 在应用中处理错误

从工具定义和日志过滤器中移除 `reconcile`。对读取、预览、审批检查和写入，请在调用变更操作或 `agent.run()` 时捕获异常。批准前请保存线程 ID 和 `action_id`。

聊天回执仍可通过原注册配置恢复。如果已保存执行权声明但没有回执，`restore()` 现在会直接返回 `outcome_unknown`，不查询服务。提供其他变更选项前，请[核实原操作](../guides/recovery.md#verify-the-receipt)。SDK 绝不会重试该写入。

## 迁移直接预览

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview=False`。立即调用函数会返回已验证的业务结果，不使用线程存储。

丢弃尚未使用的哈希值。[调用函数](approval.md#call-an-action-as-a-function)以显示新方案。通过相同途径提交显示的 `action_id`。若条款发生变化，请重新请求确认。

## 0.3.0 以来的变更

为每个使用 `preview` 的变更操作指定稳定的 `id`，例如 `@tool(id="booking.update", preview=quote)`。读取工具可以省略该字段。在同一智能体或 MCP 服务器中，所有提供的 ID 必须唯一。保留现有工具名称。

部署前请[检查待处理的审批和写入](../guides/recovery.md#switch-traffic-safely)。如果已保存的方案或已声明执行权的写入缺少原工具 ID，SDK 会引发异常。若配置了轮次日志记录器，它会报告 `thread_conflict`。重试写入前，请使用操作 ID 查询原服务。

工具输入现在也会验证默认值。例如，请使用 `guests: int = 2` 而非 `guests: int = "2"`。

检查 Pydantic 的 `Annotated` 约束、验证器和序列化器。直接调用使用参数名。智能体和 MCP 使用输入别名，并接收序列化后的结果。

## 从 0.2 升级到 0.3

从 0.2 升级前，请先[处理待完成的写入并安全切换存储](../guides/recovery.md#switch-traffic-safely)。

### 更新应用

升级 [agent-inside](README.md)，必要时同时安装 [MCP 可选依赖](mcp.md)。wheel 包已包含 Rust 运行时。

使用 `@tool()` 装饰带类型的查询函数。保留文档字符串和返回类型注解。将装饰后的函数传入 `Agent(model, tools=[...])`。

为 MCP 显式设置 `enabled`。在业务服务中重新核对权限。切换签发方前，请停用旧令牌端点，撤销过时的授权和令牌。新资源必须重新授权。

### 保留 Chat Completions 端点

保留端点 URL、API 密钥和模型 ID。首次运行对话之前，请替换旧连接。

用 `agent-inside` 和 `openai` 替换 `agent-inside[chat]` 可选依赖。用 `agent_inside.providers` 中的 `create_openai` 替换 `openai_compatible`。通过 `base_url` 和 `api_key` 配置 `AsyncOpenAI` 客户端，然后将 `create_openai(client)(model_id)` 作为[模型](models.md)传入。

### 迁移需要审批的写入

在 `tools` 中同时注册变更操作和读取工具。每个智能体变更操作都需要预览。在智能体上设置契约版本 `version`，每次调用都要传入持久化存储 `storage`。请明确要求[人工审批](../guides/approval.md)。

用 `tools` 和 `version` 替换 `actions` 和 `contract_version`。用持久化的线程替换每次运行时传入的 `operation` 和 `journal`。将 `context`、`revision`（原名 `expected_version`）和 `action_id` 设为仅限关键字传递的参数。用 `action_id` 防止重复写入并查找回执。

[重新打开线程](approval.md#confirm-or-decline)以确认或恢复变更。切勿对 0.3 的变更操作重放 0.2 的决定。

### 其他变更

| 以往的用法 | 0.3 版的用法 |
| --- | --- |
| 模型选择与独立审核服务 | 默认使用一个模型。用 `reviewer` 覆盖审核配置。若需专门的文本审核模型，请使用 `provider.decision_model(id)`。参见[模型](models.md#choose-a-separate-reviewer)。 |
| 聊天与恢复分别使用 HTTP 处理程序 | 使用[同一个需要身份验证的端点](../guides/http.md)处理提问、决定和恢复请求。 |
| 单独管理身份验证或个人令牌存储 | 复用宿主已验证的身份或现有 OAuth 签发方。无需管理令牌。 |
| 带类型的回复和附件 | 每轮传入[文件和输出模式](inputs.md#send-an-image)。在应用中设置上传限制。 |
| 长对话 | [线程](agent.md#thread)只保留有限的近期对话，不自动生成摘要。 |
| 自动拆分结果 | 业务服务每次返回一页，并在工具中声明游标。 |
| 跟踪 | 使用 `on_progress` 和报告的 token 用量。不内置导出器。 |

更早的集成方式请参见 [0.2.0 源码](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)。
