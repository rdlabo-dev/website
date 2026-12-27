---
title: "HTTP 协议"
sourceRevision: 520982d557695a58599fcd3fb6e6dabf2f8ada037c6c2c3d1cb023d9d07a7038
---

[配置路由](../examples/http.md)

## 请求

设置 `Content-Type: application/json`。发送不超过 64 KiB 的 UTF-8 JSON。仅使用下列字段，原样传回 ID。两个 SDK 都会像 JavaScript 的 `String.trim()` 一样去除问题两端的空白，并拒绝空问题。

| 请求 | JSON 请求体 |
| --- | --- |
| 问题 | `{ "question": "Do you have a table for four?" }` |
| 使用调用方生成的 UUID 首次提问 | `{ "question": "Do you have a table for four?", "newThreadId": "00000000-0000-4000-8000-000000000001" }` |
| 追问 | `{ "threadId": "...", "question": "What about six?" }` |
| 恢复 | `{ "threadId": "...", "restore": true }` |
| 批准 | `{ "actionId": "...", "action": "approve" }` |
| 拒绝 | `{ "actionId": "...", "action": "reject" }` |

将显示的提案 ID 作为 `actionId`。用户明确选择后，将 `action` 设为 `"approve"` 或 `"reject"`。客户端不能提供上下文或支出上限。

要恢复丢失的 JSON 或 SSE 首次答复，请先持久化新的 UUID，再通过 `newThreadId` 随问题发送。这需要限定范围的存储。只有提问可包含此字段。与 `threadId` 一起使用或发送无效 UUID 会在流开始前返回 HTTP 400。

答复丢失时，用该 UUID 发送 `{ "threadId": "...", "restore": true }`，检查已保存的问题和回执。用已保存的 ID 重复创建会返回 HTTP 409 或 SSE `thread_conflict` 错误。首个请求仍在处理时，查询可能发生冲突。重试前请核实可能发生的写入。

## 响应

不使用存储时，成功的读取会返回 `status`，答复位于 `output` 中。

```json
{"status":"completed","output":"19:00"}
```

启用存储后，即便只执行读取，`handle` 也会在线程保存后返回 `threadId`。后续问题请带上该 UUID。

发送 `restore: true` 和同一 UUID 可重新打开已保存的对话，只读智能体也支持。选择存储前先授权对话访问。无论使用 JSON 还是 SSE，调用者都会收到保留的用户消息和助手答复。若 `threadId` 不是 UUID，在流式传输前返回 HTTP 400。

```json
{
  "threadId": "00000000-0000-4000-8000-000000000001",
  "status": "completed",
  "output": "19:00",
  "history": [
    { "role": "user", "content": "What times are available?" },
    { "role": "assistant", "content": "19:00" }
  ]
}
```

只有恢复操作包含 `history`。显示消息前请查看[保留的内容](context.md#conversation-history)。恢复的答复可能已经是助手的最后一条消息。如果最后一对问答超出历史上限，`history` 为空，`output` 仍包含已完成的答复。HTTP 以 JSON 文本返回结构化答复。

### 待审批

当 `status` 为 `pending` 时，显示摘要、变更内容、可能的警告和到期时间。保留显示的 `actionId` 供决策时使用。以下 [ASGI 示例](../../test/app_http.py)缩短了 ID。

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Change the number of guests?",
  "changes": { "guests": 4 },
  "warnings": ["Nonrefundable"],
  "expiresAt": 1797927492855
}
```

### 审批后

只有 `executed` 才确认写入。用户拒绝提案时状态为 `rejected`。SDK 确认没有发生变更时状态为 `not_executed`。

如果当前没有结果，恢复时会返回保留的历史以及 `status: null`。遇到 `outcome_unknown` 时，请用宿主 SDK 的恢复方法获取操作 ID，核实原回执后再重试。HTTP 和 SSE 在此状态下省略 ID。JSON 和 SSE 的待审批提案及恢复的回执中包含 `actionId`。恢复丢失的答复时，请将其与提交的 ID 比对。

```json
{
  "status": "executed",
  "output": "Booked for four guests",
  "threadId": "..."
}
```

## HTTP 状态码

收到 HTTP 200 时检查 `status` 以区分答复、提案和回执。请求检查在流式传输前完成。

| 状态 | 含义 | 响应格式 |
| --- | --- | --- |
| 400 | JSON 或消息字段无效，包括空问题 | JSON 和 SSE |
| 405 | 使用了 POST 以外的方法 | JSON 和 SSE |
| 406 | `Accept` 既不接受 JSON，也不接受 SSE | JSON 和 SSE |
| 409 | `thread_conflict` | JSON |
| 413 | 请求体超过 64 KiB | JSON 和 SSE |
| 415 | 不支持的 `Content-Type` | JSON 和 SSE |
| 422 | `limit` 或 `max_steps` | JSON |
| 500 | 轮次启动或执行失败 | JSON |

422 表示本轮达到处理上限。重试前调整请求或预算。等待速率限制重置无济于事。请求体超过 64 KiB 时，处理程序在本轮开始前返回 413。

[轮次停止](errors.md#when-a-turn-stops)时返回 JSON 对象，例如 `{"error":"thread_conflict"}`、`{"error":"limit","limitReason":"token_budget"}`、`{"error":"max_steps"}` 或 `{"error":"error"}`。对于 `limit`，`limitReason` 可以是 `request_size`、`token_budget`，也可以省略。500 响应会省略内部详细信息。400 和 413 等请求错误的响应体为空。

## 流式传输

发送 `Accept: text/event-stream` 即可获取进度、实时文本片段和最终答复。处理程序遵循 `Accept` 权重，默认使用 JSON。以下是简单示例。

```text
event: progress
data: {"stage":"generate"}

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

每个 `progress` 事件都携带 JSON 对象。读取其中的 `stage` 即可识别当前步骤。阶段包括 `compress`（SDK [汇总先前轮次](context.md#long-conversations)时）、`generate`、`tool`（模型选择工具或构造工具调用时）、`read` 和 `preview`。在 `tool`、`read` 和 `preview` 阶段，对象还可包含已授权工具的描述，例如 `{"stage":"tool","description":"List open tables"}`。

只有未指定结构化 `output` 模式的只读轮次或无工具轮次才会实时传输 `text` 片段。HTTP 请求不接受附件字段。直接使用 SDK 的流式 API 时，带附件的答复会先缓冲，因为提供商可能直到结束时才能拒绝不支持的文件。如果模型在开始调用工具前输出了开场白，或提前停止，处理程序会发送 `event: reset`（`data: null`），让客户端在 `tool` 阶段或终止事件之前清除草稿。已授权变更操作的轮次会先缓冲答复文本，再通过 `event: result` 传递答复。

流式传输开始后 HTTP 状态保持 200。请处理两种终止事件。成功的 `result` 含有与上文相同的 JSON，始终优先于先前的 `text` 片段。`error` 事件携带与 JSON 相同的错误对象，包括可用的限制原因。

断线后客户端停止等待。在 Fetch 和 ASGI 中，执行前取消可能阻止写入。执行开始后，服务器会继续处理直至保存回执。进程崩溃或存储故障可能使结果不确定。提出其他变更前先[核实原写入的结果](errors.md#when-the-outcome-is-unknown)。

## 限制

运行时将问题限制为 16 KiB，添加附件前序列化的模型请求限制为 64 KiB。宿主设置附件限制。在[轮次日志](context.md#limits)中查看限制详情和 token 数。

每个问题都使用宿主创建智能体时设置的步数上限（[TypeScript](../typescript/agent.md#limit-steps-per-question)、[Python](../python/agent.md#limit-steps-per-question)），默认为 5。客户端在请求正文中发送 `limits` 或 `maxSteps` 会收到 HTTP 400。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。每次模型请求都计入预算。设置预算后，如果预算用尽，或提供商未报告 token 数、报告的计数为负数、非整数或超出安全范围，SDK 将阻止下一次模型请求。单次答复可能超出剩余额度。
