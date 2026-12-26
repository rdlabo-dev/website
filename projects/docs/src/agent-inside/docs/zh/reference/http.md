---
title: "HTTP 协议"
sourceRevision: 1b5788fc64213af223ee8d2461b233eae3f64e66a2707ebe61a22208a1b35222
---

[配置路由](../examples/http.md)

## 请求

设置 `Content-Type: application/json`。发送不超过 64 KiB 的 UTF-8 JSON。仅使用下列字段，原样传回 ID。两个 SDK 都会像 JavaScript 的 `String.trim()` 一样去除问题两端的空白，并拒绝空问题。

| 请求 | JSON 请求体 |
| --- | --- |
| 问题 | `{ "question": "Do you have a table for four?" }` |
| 追问 | `{ "threadId": "...", "question": "What about six?" }` |
| 恢复 | `{ "threadId": "...", "restore": true }` |
| 批准 | `{ "actionId": "...", "action": "approve" }` |
| 拒绝 | `{ "actionId": "...", "action": "reject" }` |

将显示的提案 ID 作为 `actionId`。用户明确选择后，将 `action` 设为 `"approve"` 或 `"reject"`。客户端不能提供上下文或支出上限。

## 响应

不使用存储时，成功的读取会返回 `status`，答复位于 `output` 中。

```json
{"status":"completed","output":"19:00"}
```

使用存储时，即使只进行读取，`handle` 也会在线程保存后返回 `threadId`。追问时请发送该 UUID。如果第一轮在保存前停止，重试时请省略 ID。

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

只有恢复操作包含 `history`。显示消息前请查看[保留的内容](context.md#conversation-history)。恢复的输出可能已是最后一条助手消息。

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

没有当前结果时，恢复操作返回保留的历史和 `status: null`。若为 `outcome_unknown`，重试前请核实原始回执。JSON 和 SSE 在待审批提案及恢复的回执中都包含 `actionId`。恢复丢失的答复时，请与提交的 ID 比较。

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
data: "generate"

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

进度阶段包括 `compress`（SDK [汇总先前轮次](context.md#long-conversations)时）、`generate`、`tool`（模型选择或构建工具调用时）、`review`、`read` 和 `preview`。对于 `tool`、`read` 和 `preview`，若已授权工具有描述，`event: progress` 会发送 `{"stage":"tool","description":"..."}` 来代替单个字符串。

实时 `text` 片段仅在无需审核答复的步骤中传输（只读或无工具且未指定结构化 `output` 模式的轮次）。HTTP 请求拒绝附件字段。在 SDK 直接流式 API 中，带附件的答复会先缓冲，因为提供商可能到结束时才拒绝不支持的文件。如果模型在调用工具前输出开场白或提前停止，处理程序会发送 `event: reset`（`data: null`），让客户端在 `progress: "tool"` 或终止事件之前清空草稿。存在已授权变更操作时，答复会缓冲到 `answer.review` 通过，再通过 `event: result` 传递验证后的答复。

流式传输开始后 HTTP 状态保持 200。请处理两种终止事件。成功的 `result` 含有与上文相同的 JSON，始终优先于先前的 `text` 片段。`error` 事件携带与 JSON 相同的错误对象，包括可用的限制原因。

断线后客户端停止等待。在 Fetch 和 ASGI 中，执行前取消可能阻止写入。执行开始后，服务器会继续处理直至保存回执。进程崩溃或存储故障可能使结果不确定。提出其他变更前先[核实原写入的结果](errors.md#when-the-outcome-is-unknown)。

## 限制

运行时将问题限制为 16 KiB，添加附件前序列化的模型请求限制为 64 KiB。宿主设置附件限制。在[轮次日志](context.md#limits)中查看限制详情和 token 数。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。每次生成和审核都计入预算。设置预算后，如果预算耗尽，或提供商未报告 token 数量，或报告的数量为负数、小数或超出安全整数范围，下一次模型请求就会被阻止。单次答复可能超出剩余额度。
