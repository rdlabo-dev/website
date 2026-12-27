---
title: "智能体 API 参考（Python）"
sourceRevision: 3e417f4ab01815b2eb68b1ecb8a117b40b23721db1d669d84b0e5bee3aeee441
---

## Agent()

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | [含 `generate` 的对象](python-models.md#what-model-accepts)或[三个模型](../python/agent.md#route-questions-by-difficulty) | 是 | — | 生成答复或提议调用工具。 |
| `router` | [含 `generate` 的对象](python-models.md#how-the-sdk-selects-a-model) | 否 | 三级配置下为 `routine` | 选择处理每个问题的层级。仅用一个模型时省略。 |
| `tools` | 装饰后的函数序列 | 否 | 空 | 仅注册该智能体需要的操作。 |
| `limits["max_steps"]` | 1 到 255 的整数 | 否 | 5 | [每个问题的步数](../python/agent.md#limit-steps-per-question)，包括纠正。最后一步完成查询或重复查询时，模型还可不使用工具再回答一次。 |
| `version` | string | 有变更操作时 | 无 | 标识已保存的契约。 |
| `logger` | [日志记录器](logging.md) | 否 | 无 | 记录诊断事件。 |

## async agent.run()

先传入问题，再传入关键字参数。参阅[上下文和历史记录](context.md)，了解模型能看到哪些内容。

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `question` | string | 提问时 | — | 用户消息。 |
| `context` | 应用定义 | 工具需要时 | 无 | 将应用确定的值、当前权限和服务传给工具。 |
| `storage` | [线程存储](../python/storage.md) | 变更操作或已保存线程 | 无 | 在当前调用者的范围内保存轮次。 |
| `new_thread_id` | UUID 字符串 | 否 | 启用存储时生成 | [恢复首次答复](../python/storage.md#recover-a-missing-first-reply)。需要存储。请省略 `thread_id`。 |
| `thread_id` | UUID 字符串 | 继续对话时 | 有存储时新建线程 | [继续已保存的对话](../python/agent.md#run-the-agent)。 |
| `instructions` | string | 否 | 无 | 应用为本轮提供的可信指导。 |
| `ephemeral` | JSON 对象 | 否 | 无 | 本轮模型可见的事实。 |
| `files` | [附件](../python/agent.md#attach-images-and-pdfs) | 否 | 空 | 按顺序发送文件。 |
| `output` | Python 类型 | 否 | 文本 | 请求[带类型的答复](../python/agent.md#get-a-typed-response)。 |
| `token_budget` | 整数 | 否 | 无自定义预算 | 每次请求分类或生成前检查可用 token 数。 |
| `preview` | Boolean | 否 | `True` | 要求人工审批。只有宿主可以更改。 |
| `approval_timeout_ms` | 整数 | 否 | 900000 | 每份提案的有效期，单位为毫秒，必须为正值。 |

### 批准或拒绝提案

省略问题。只提供以下字段、作用域相同的 `storage` 和最新的 `context`。智能体必须注册变更操作才能[接受决定](../python/approval.md#request-approval-in-chat)。

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `action_id` | string | 是 | — | 使用所显示提案的 ID。 |
| `action` | string | 是 | — | 做出选择后发送 `approve` 或 `reject`。 |

## agent.stream()

使用与 `agent.run()` 相同的问题和选项。通过 `agent.run()` 发送审批决定。调用 `agent.stream()` 会立即开始轮次，并返回包含三个成员的 `StreamResult`。

- 遍历 `stream` 以接收[进度、文本和重置事件](../python/agent.md#track-the-agent-loop)。文本是临时的。若本轮存在已授权的操作、结构化输出或附件，则直到返回最终结果时才会发送文本。
- 等待 `result` 获取结果，即使流未输出文本。提供商在发出结束信号前断开连接会导致轮次失败。
- 如果提前停止读取，等待 `close()` 以取消并等到清理完成。取消无法撤销已开始的写入。

## 结果

检查 `result.status` 以决定应用的下一步操作。

| 状态 | 处理方式 |
| --- | --- |
| `completed` | 读取 `result.output` 获取答复或带类型的答案。 |
| `pending` | [显示提案并请求决定](../python/approval.md#approve-or-reject)。 |
| `executed` | 显示 `output` 中的公开确认信息并重新加载记录。 |
| `rejected` | 用户已拒绝提案。保持记录不变。 |
| `not_executed` | 服务已确认没有写入。提出变更前先刷新数据。 |
| `outcome_unknown` | 重试前请[核实原始回执](errors.md#when-the-outcome-is-unknown)。 |

| 属性 | 类型 | 可用条件 |
| --- | --- | --- |
| `status` | string | 始终存在。参阅上文的六种状态。 |
| `usage` | Usage | 仅统计本次调用的[模型请求数和报告的 token 数](../python/agent.md#log-calls-and-token-usage)。 |
| `thread_id` | string | 为存储返回线程 ID 时。 |
| `output` | 文本或带类型的答复 | `completed` 提供答复。`executed`、`rejected` 和 `not_executed` 提供回执文本。 |
| `action_id` | string | 待审批的提案、回执或 `outcome_unknown`。 |
| `tool_id` | string | 仅限待审批提案。标识工具定义。 |
| `summary` | string | 仅限待审批提案。 |
| `changes` | 对象 | 仅限待审批提案。 |
| `warnings` | 字符串列表 | 待审批提案中的可选字段。 |
| `expires_at` | 整数 | 仅限待审批提案。Unix 时间，单位为毫秒。 |

## 处理已停止的轮次

捕获 `AgentError`（来自 `agent_inside`）并检查 `reason` 和 `limit_reason`。应用异常单独传播。重试写入前，请[选择恢复措施](errors.md#when-a-turn-stops)。

## async agent.restore()

`await agent.restore(thread_id, context=context, storage=storage)` 返回[保存的对话和最新结果](../python/agent.md#retrieve-a-conversation)。如果工具需要，请提供 `context`。

要恢复 `run` 或 `stream` 的结构化答复，请通过 `output` 传入对应的对象模式。该模式必须能接受已保存的 JSON，且不改变其值。纯文本答复、未记录结构化输出的旧答复或不兼容的数据会引发 `thread_conflict`。省略 `output` 即可以文本形式读取保存的答复。此选项只影响状态为 `completed` 的答复。

## async agent.handle()

使用同一个[经过身份验证的 HTTP 端点](../examples/http.md)处理问题、决定和恢复请求。

`await agent.handle(scope, receive, send, context=context, storage=storage)` 发送响应并返回 `None`。

| ASGI 必需参数 | 类型 | 用途 |
| --- | --- | --- |
| `scope` | 字典 | HTTP 请求元数据。 |
| `receive` | 异步可调用对象 | 读取请求事件。 |
| `send` | 异步可调用对象 | 发送响应事件。 |

宿主选项为 `context`、`storage`、`instructions`、`ephemeral`、`token_budget`、`preview` 和 `approval_timeout_ms`，[默认值与提问时相同](#async-agentrun)。

[Python 参考](python.md#agent)
