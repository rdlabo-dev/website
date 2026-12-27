---
title: "智能体 API 参考（TypeScript）"
sourceRevision: 06d56e3be2bd566db9f2daed28e5035d35e707302e5a5e8699a5a9ca21f7fad6
---

## createAgent()

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | [语言模型](typescript-models.md#what-model-accepts)或[三个模型](../typescript/agent.md#route-questions-by-difficulty) | 是 | — | 生成答复或提议调用工具。 |
| `router` | [语言模型](typescript-models.md#how-the-sdk-selects-a-model) | 否 | 三级配置下为 `routine` | 选择处理每个问题的层级。仅用一个模型时省略。 |
| `tools` | 按名称索引的工具映射 | 否 | 空 | 仅注册该智能体需要的操作。 |
| `limits.maxSteps` | 1 到 255 的整数 | 否 | 5 | [每个问题的步数](../typescript/agent.md#limit-steps-per-question)，包括纠正。最后一步完成查询或重复查询时，模型还可不使用工具再回答一次。 |
| `version` | string | 有变更操作时 | 无 | 标识已保存的契约。 |
| `logger` | [日志记录器](logging.md) | 否 | 无 | 记录诊断事件。 |

## async agent.run()

第一个参数传入问题，第二个参数传入包含下列任意属性的对象。参阅[上下文和历史记录](context.md)，了解模型能看到哪些内容。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `context` | 应用定义 | 工具需要时 | 无 | 将应用确定的值、当前权限和服务传给工具。 |
| `storage` | [线程存储](../typescript/storage.md) | 变更操作或已保存线程 | 无 | 在当前调用者的范围内保存轮次。 |
| `newThreadId` | UUID 字符串 | 否 | 启用存储时生成 | [恢复首次答复](../typescript/storage.md#recover-a-missing-first-reply)。需要存储。请省略 `threadId`。 |
| `threadId` | UUID 字符串 | 继续对话时 | 有存储时新建线程 | [继续已保存的对话](../typescript/agent.md#run-the-agent)。 |
| `instructions` | string | 否 | 无 | 应用为本轮提供的可信指导。 |
| `ephemeral` | JSON 对象 | 否 | 无 | 提供模型回答此问题时[应考虑的事实](../typescript/agent.md#give-the-model-information-from-your-app)。 |
| `files` | [附件](../typescript/agent.md#attach-images-and-pdfs) | 否 | 空 | 按顺序发送文件。 |
| `output` | 对象模式 | 否 | 文本 | 请求[带类型的答复](../typescript/agent.md#get-a-typed-response)。 |
| `tokenBudget` | 整数 | 否 | 无自定义预算 | 每次请求分类或生成前检查可用 token 数。 |
| `preview` | Boolean | 否 | `true` | 要求人工审批。只有宿主可以更改。 |
| `approvalTimeoutMs` | 整数 | 否 | 900000 | 每份提案的有效期，单位为毫秒，必须为正值。 |
| `signal` | AbortSignal | 否 | 无 | 请求取消。 |

### 批准或拒绝提案

省略问题。只提供以下字段、作用域相同的 `storage` 和最新的 `context`（以及可选的 `signal`）。智能体必须注册变更操作才能[接受决定](../typescript/approval.md#request-approval-in-chat)。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `actionId` | string | 是 | — | 使用所显示提案的 ID。 |
| `action` | string | 是 | — | 做出选择后发送 `approve` 或 `reject`。 |

## agent.stream()

使用与 `agent.run()` 相同的问题和选项。通过 `agent.run()` 发送审批决定。调用 `agent.stream()` 会立即开始轮次，并返回包含三个成员的 `StreamResult`。

- 遍历 `stream` 以接收[进度、文本和重置事件](../typescript/agent.md#track-the-agent-loop)。文本是临时的。若本轮存在已授权的操作、结构化输出或附件，则直到返回最终结果时才会发送文本。
- 排除 OpenAI Responses 中标记为 `commentary` 的消息。如果消息开始时未指定阶段，文本会缓冲到该项结束，以便在稍后收到 `commentary` 标签时仍能将其排除。
- 等待 `result` 获取结果，即使流未输出文本。提供商在发出结束信号前断开连接会导致轮次失败。
- 如果提前停止读取，等待 `close()` 以取消并等到清理完成。取消无法撤销已开始的写入。

## 结果

检查结果的 `status`（由 `agent.run()` 返回）以决定下一步。若调用抛出异常，请检查[停止原因](errors.md#when-a-turn-stops)。

| 状态 | 处理方式 |
| --- | --- |
| `completed` | 读取 `result.output` 获取答复或带类型的答案。 |
| `pending` | [显示提案并请求决定](../typescript/approval.md#request-approval-in-chat)。 |
| `executed` | 显示 `output` 中的公开确认信息并重新加载记录。 |
| `rejected` | 用户已拒绝提案。保持记录不变。 |
| `not_executed` | 服务已确认没有写入。提出变更前先刷新数据。 |
| `outcome_unknown` | 重试前请[核实原始回执](errors.md#when-the-outcome-is-unknown)。 |

| 属性 | 类型 | 可用条件 |
| --- | --- | --- |
| `status` | string | 始终存在。参阅上文的六种状态。 |
| `usage` | Usage | 仅统计本次调用的[模型请求数和报告的 token 数](../typescript/agent.md#log-calls-and-token-usage)。 |
| `threadId` | string | 为存储返回线程 ID 时。 |
| `output` | 文本或带类型的答复 | `completed` 提供答复。`executed`、`rejected` 和 `not_executed` 提供回执文本。 |
| `actionId` | string | 待审批的提案、回执或 `outcome_unknown`。 |
| `toolId` | string | 仅限待审批提案。标识工具定义。 |
| `summary` | string | 仅限待审批提案。 |
| `changes` | 对象 | 仅限待审批提案。 |
| `warnings` | 字符串列表 | 待审批提案中的可选字段。 |
| `expiresAt` | 整数 | 仅限待审批提案。Unix 时间，单位为毫秒。 |

## 处理已停止的轮次

捕获 `AgentError`（来自 `@agent-inside/core`）并检查 `reason` 和 `limitReason`。应用异常单独传播。重试写入前，请[选择恢复措施](errors.md#when-a-turn-stops)。

## async agent.restore()

`await agent.restore(threadId, { context, storage })` 返回[保存的对话和最新结果](../typescript/agent.md#retrieve-a-conversation)。如果工具需要，请提供 `context`。

要恢复 `run` 或 `stream` 的结构化答复，请通过 `output` 传入对应的对象模式。该模式必须能接受已保存的 JSON，且不改变其值。纯文本答复、未记录结构化输出的旧答复或不兼容的数据会引发 `thread_conflict`。省略 `output` 即可以文本形式读取保存的答复。此选项只影响状态为 `completed` 的答复。

## async agent.handle()

使用同一个[经过身份验证的 HTTP 端点](../examples/http.md)处理问题、决定和恢复请求。

`return agent.handle(request, { context, storage })` 接收 Fetch 的 `request` 并返回 `Promise<Response>`。

宿主选项为 `context`、`storage`、`instructions`、`ephemeral`、`tokenBudget`、`preview` 和 `approvalTimeoutMs`，[默认值与提问时相同](#async-agentrun)。

[TypeScript 参考](@agent-inside.core.md#createagent)
