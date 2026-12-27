---
title: "迁移指南（Python）"
sourceRevision: a5274955a41aacf2024ed85c6f1697a474aea331ed416895009e31e530f1ff4c
---

**从带有模型审核机制的版本升级？** 请[移除审核器配置](../reference/python-models.md#migrate-from-model-review)，并检查应用如何确认变更。配置三个模型层级时，可以使用独立的 `router` 为问题分类。

从已安装的版本开始。若持久化线程，切换环境前请检查存储格式变更。

## 从 0.7.x 迁移

对于操作，请[同时检查 `action_id` 和获批修订版本](../migration.md#check-approval-separately-from-the-operation-id)，[在基于过期版本写入前抛出 `VersionConflictError`](../migration.md#report-a-stale-revision-before-writing)，并[用字符串表示大整数 ID](../migration.md#preserve-numeric-action-inputs)。

直接提出操作时，现在使用 JSON 验证，批准已保存的提案时也一样。例如，传入 ISO 日期字符串时，`date | str` 参数可能收到 `date` 对象。直接读取和使用 `preview=False` 的即时调用仍使用 Python 验证。如果这一变化会影响操作行为，请在升级前用旧 SDK 处理完待审批的提案，并更改工具契约版本。

如果只需最终结果，请继续使用 `agent.run()`。SDK 不再接受 `on_progress`。要显示进度，请[遍历 `agent.stream()` 的事件](agent.md#track-the-agent-loop)并等待 `streamed.result` 以获取同一轮的结果。

对于 [HTTP 事件流](../reference/http.md#streaming)，请从每个 `progress` 事件的 JSON 对象中读取 `stage` 和可选的 `description`。在所有服务器升级完成之前，也应接受直接用字符串表示的阶段。新增的 `tool` 和 `preview` 阶段分别表示选择工具和准备提案。仅显示最终答复的客户端可以忽略 `text` 和 `reset`。

构造 `Agent` 时配置工具、模型和版本。使用 `enabled` 为每次调用调整工具的可用性。自定义模型只需实现 `generate`，供 `run()` 和 `stream()` 调用。智能体不再使用自定义的 `generate_stream` 方法。

现在，即使问题和答复超出历史记录上限，`restore()` 仍会在 `output` 中返回最近一次已完成的答复。保存结构化答复时，SDK 会将其格式记录在线程的不透明状态中。保存结构化答复前，请升级所有读取该存储的组件。旧版 SDK 可能拒绝加载这些线程。

## 从 0.6.x 迁移

### 使用线程 ID 继续对话

移除应用传给 `agent.run()` 的问答对。SDK 现在只从已保存的线程读取对话历史。

- 要[继续对话](agent.md#run-the-agent)，从首轮开始传入 `storage`。每次追问都传入返回的 `thread_id` 和相同的存储。
- 对于屏幕上选定的人数等[临时信息](agent.md#give-the-model-information-from-your-app)，在需要它的轮次传入 `ephemeral`。

SDK 不导入其他聊天服务的对话记录。请在应用中保留这些消息，并为后续交流创建新线程。

### 分开存放新旧快照

使用旧 SDK 和原存储处理待审批提案，核实结果未知的写入。新线程保存在单独的命名空间。新 SDK 无法读取旧快照，即使其中没有摘要。请参阅[切换环境与回滚](../migration.md#incompatible-storage-formats)。

### 更新自定义存储

[`ThreadStorage` 协议](../reference/python-storage.md#load-and-save)现有两个异步方法 `load` 和 `save`。内置适配器已实现这两个方法。

| 0.6.1 中的行为 | 变化 |
| --- | --- |
| `with_lock` | SDK 不再调用此方法。请在 `save` 中处理并发更新。 |
| `load(key)` 以字符串形式返回现有线程 | `load(thread_id)` 返回 `Thread`，不存在时返回 `None`。 |
| `save(key, data)` 替换字符串 | `save(thread_id, thread, added)` 检查版本并原子提交下一版本。 |
| SDK 默认给键添加前缀 | 自定义存储收到原始线程 ID。请在适配器中将访问权限限定为获授权的用户和资源。 |

也请用这两个方法替换 0.6.0 中的行上下文管理器。

版本为 0 时，仅在线程不存在时创建。其他版本必须匹配。提交 `version + 1`，成功返回 `True`。仅在冲突时返回 `False`。存储失败应引发异常。

### 检查恢复结果

即使是只读智能体，恢复聊天也会返回 `history` 和最近保存的结果。没有当前结果时，确认 `status` 为 `None`。对有效但无当前操作的线程，独立工具的恢复仍返回 `None`。[HTTP 恢复](../reference/http.md#requests)通过 JSON 和 SSE 返回历史消息。迁移前检查对话访问权限、缓存和日志记录。

[长对话](../reference/context.md#long-conversations)可能需要额外调用模型以压缩历史记录。

## 从 0.5.0 迁移

### 处理停止的轮次

捕获 [`AgentError`](../reference/errors.md#when-a-turn-stops)（来自 `agent_inside`），检查 `reason` 和 `limit_reason`。在 HTTP 和 SSE 客户端中区分 `max_steps` 与 `limit`，读取可选的 `limitReason`，处理 `error`，取代此前的 `failed` 或空 500 响应。[JSON 响应状态](../reference/http.md#http-status-codes)对 `limit` 和 `max_steps` 从 429 改为 422。移除针对这些停止情况的自动退避。流式客户端仍收到错误事件。

### 更新附件和工具注解

在调用和自定义提供商中，用[附件字典](agent.md#attach-images-and-pdfs)替换文件元组。读取提案字段前，缩小 `Result` 联合类型的范围，判断依据为 `result.status`。移除直接实例化和 `isinstance(value, Result)` 检查。为注册到智能体或 MCP 的每个工具提供非空文档字符串。每个输入的验证别名应使用唯一字符串。

### 随操作 ID 发送决定

将 `approve=key` 替换为 `action_id=key, action="approve"`，将 `reject=key` 替换为 `action_id=key, action="reject"`。请重命名变更工具中名为 `action` 的业务参数。可使用 Pydantic 别名保留传输字段名。
调用 `agent.run` 或变更操作函数时，请传入限定范围的存储和上下文。

### 同时更新 HTTP 客户端与服务器

在同一次部署中更新 [HTTP 端点](../examples/http.md)的两端。在请求体中发送 `actionId` 和 `action`。旧格式的决定返回 HTTP 400。MCP 宿主回调仍返回布尔值。

## 从 0.4.0 迁移

### 用智能体调用替换线程方法

将 `agent.thread()` 替换为[智能体调用](agent.md#run-the-agent)。创建智能体时移除 `storage`，每次调用（包括 `handle`）传入限定为已验证用户和资源的存储。仅在未注册变更操作且只查询一次时可省略 `storage`。注册变更操作后，包括查询在内的所有调用都需要存储。即使仅在内存中继续对话，也要传入存储并保留返回的 `thread_id`。

| v0.4.0 | 当前 SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

每次调用都使用 `await`。通过 `token_budget` 和 `approval_timeout_ms` 设置单次调用的限制。

### 检查已保存的 ID 和 HTTP 请求

追问使用 SDK 生成的 UUID。若之前使用自定义 ID，请在旧环境中检查回执和结果未知的写入，然后不传 ID 开启新对话。应用负责维护与自身 ID 的映射。

将操作 ID 视为不透明字符串，目前长 76 个字符。用文本列存储幂等键和回执 ID，并检查下游长度限制。修改审批超时前，升级所有能恢复线程的工作进程。旧运行时可能拒绝有效期字段。

对于 [HTTP](../examples/http.md)，将三字段决策替换为 `actionId` 和 `action`。读取 `status` 和 `output` 并处理 SSE 的 `error` 事件。在轮次日志过滤器中将 `resume` 替换为 `approve` 和 `reject`。

## 更新应用

检查应用中所有使用旧 API 的位置。

### 处理结果和故障

将 `finish_reason` 和 `action_status` 替换为 [`result.status`](../reference/python-agent.md#async-agentrun)。答复返回 `completed`，写入完成返回 `executed`，提案被拒绝返回 `rejected`。从 `output` 读取文本、带类型的答复和公开确认消息。

在[轮次日志](../reference/logging.md)中查看 token 数量。将 `outcome_unknown` 作为结果处理，重试写入前检查原服务。

### 直接调用变更操作

智能体现在必须使用模型。将按名称选择操作的表单提案替换为[直接调用变更操作](approval.md#test-what-happens-when-the-price-changes)。MCP 审批回调直接接收待处理结果和可信上下文。请提供限定为调用者的存储工厂。

函数调用、表单和 MCP 各自以稳定的工具 ID 存储单个变更操作。要[通过操作恢复新的 MCP 提案](../examples/python-mcp.md#recover-a-missed-response)，请传入服务器版本。

### 将报价与审批分开

将 `preview_in_chat` 替换为 `preview`。对于价格问题，注册一个复用计价逻辑、只返回公开字段的查询。单独检查其访问权限。仅在客户端需要时才向 MCP 注册。

将询价视为普通查询。只有在服务返回回执后，才能将变更显示为已保存。

检查已保存线程中的授权工具名称。要保留该列表，请使用相同权限将查询注册为 `preview_<name>`。操作含义不变时，保留工具 ID 和契约版本。

### 读取待审批提案

在首次请求和条款变化时检查 `result.status == "pending"`。SDK 移除了结束原因 `interrupted` 以及 `result.interrupt` 和 `result.preview`。直接从结果读取 `tool_id`、`summary`、`changes`、`warnings` 和 `expires_at`，然后[显示提案并征求决定](approval.md#approve-or-reject)。

更新 [JSON 和 SSE 客户端](../reference/http.md#pending-approval)以及日志过滤器以处理 `pending`。HTTP 使用顶层 camelCase 字段。

### 在应用中处理错误

从工具定义和日志过滤器移除 `reconcile`。在调用变更操作或 `agent.run()` 的代码中捕获查询、预览、审批检查和写入的异常。批准前保存线程 ID 和 `action_id`。

对于兼容快照，请用原工具注册配置恢复聊天回执。若仅保存了写入执行权声明，`restore()` 会直接返回 `outcome_unknown`，不查询服务。提出其他变更前，请[核实原操作](../reference/errors.md#when-the-outcome-is-unknown)。SDK 不会重试写入。

### 迁移直接预览

变更操作默认要求审批。向函数或智能体传入限定范围的 `storage`。仅当应用允许立即执行时，才可在可信宿主代码中设置 `preview=False`。立即调用函数会返回已验证的业务结果，不保存到线程。

丢弃尚未使用的哈希值。[调用函数](approval.md#test-what-happens-when-the-price-changes)显示新提案。通过相同渠道发送显示的 `action_id`。若条款变化，重新征求决定。

## 0.3.0 以来的变更

### 跨部署识别变更操作

给每个使用 `preview` 的变更操作指定稳定的 `id`，例如 `@tool(id="booking.update", preview=quote)`。查询可省略它。在智能体或 MCP 服务器内 ID 必须唯一。保留原工具名称。

### 部署前检查待处理写入

部署前[检查待处理的审批和写入](../migration.md#switch-environments-safely)。如果已保存的提案或已声明执行权的写入缺少原工具 ID，SDK 会引发异常，若配置了日志记录器还会记录 `thread_conflict`。重试写入前用操作 ID 查询原服务。

### 检查输入验证

SDK 也会验证工具输入的默认值。例如，将 `guests: int = "2"` 改为 `guests: int = 2`。
检查 Pydantic `Annotated` 的约束、验证器和序列化器。直接调用使用参数名。智能体和 MCP 使用输入别名并接收序列化结果。

## 从 0.2 迁移到 0.3

从 0.2 迁移前，[处理待定写入并安全切换存储](../migration.md#switch-environments-safely)。

### 更新应用程序

更新 [agent-inside](README.md)，根据需要添加 [MCP 可选依赖](../examples/python-mcp.md)。wheel 包含 Rust 运行时。

用 `@tool()` 装饰带类型的查询，保留文档字符串和返回类型注解。将装饰后的函数传给 `Agent(model, tools=[...])`。

使用 MCP 时，显式设置 `enabled` 并在业务服务中重新检查权限。切换签发方前，停用旧令牌端点，撤销不再使用的授权和令牌。为新资源重新取得授权。

### 迁移模型路由

0.3 移除了自动路由。当前 SDK 中，将[三个模型](agent.md#route-questions-by-difficulty)传给 `model` 即可逐个路由问题。
SDK 用 `routine.generate` 分类问题，再由所选模型提出调用或回答。移除自定义适配器中的旧参数 `tier`。

### 保留 Chat Completions 端点

复用 URL、API 密钥和模型 ID。开始对话前更新连接设置。

将 `agent-inside[chat]` 替换为 `agent-inside` 和 `openai`。将 `openai_compatible` 替换为 `create_openai`（来自 `agent_inside.providers`）。设置 `base_url` 和 `api_key`（位于 `AsyncOpenAI` 上），然后将 `create_openai(client)(model_id)` 作为[模型](agent.md#choose-a-model-for-the-task)传入。

### 迁移需要审批的写入

在 `tools` 中同时注册变更和查询。每个智能体变更操作都需要预览。为智能体设置契约版本 `version`，每次调用都传入持久化存储 `storage`。请取得明确的[用户批准](approval.md)。

将 `actions` 和 `contract_version` 替换为 `tools` 和 `version`。使用已保存的线程代替每次运行时传入的 `operation` 和 `journal`。将 `context`、`revision`（原名 `expected_version`）和 `action_id` 设为仅限关键字传递的参数。用 `action_id` 防止重复写入并查找回执。

[重新打开线程](approval.md#approve-or-reject)以核实或恢复变更。切勿将 0.2 的决定用于 0.3 的变更操作。

### 其他变更

| 原有行为 | 0.3 的行为 |
| --- | --- |
| 聊天与恢复使用不同的 HTTP 处理程序 | [单个经过身份验证的端点](../examples/http.md)处理问题、决定和恢复。 |
| 单独验证或存储个人令牌 | 复用宿主已验证的身份或现有 OAuth 签发方，无需单独管理令牌。 |
| 带类型的答复和附件 | 每轮传入[文件和输出模式](agent.md#attach-images-and-pdfs)，由应用限制上传。 |
| 长对话 | [线程](agent.md#run-the-agent)只保留有限的近期对话，不自动生成摘要。 |
| 结果自动分页 | 业务服务每次返回一页，在工具中声明游标。 |
| 跟踪 | 使用 `agent.stream()` 进度事件和报告的 token 数量。未内置导出器。 |

旧版集成请参阅 [0.2.0 源码](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)。
