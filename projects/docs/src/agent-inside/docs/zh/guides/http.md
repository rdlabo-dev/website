---
title: "通过 HTTP 聊天"
sourceRevision: 82b41ecaf226aa7b51235e87c88ae7a98c484900bbe1091498ab70a561702a74
---

用一条需要身份验证的 POST 路由处理新问题、追问、决定和恢复丢失回复的请求。要跨请求继续对话，请在 [TypeScript](../typescript/approval.md#thread-storage) 或 [Python](../python/approval.md#thread-storage) 中配置线程存储。

应用负责验证调用者身份、防范 CSRF 攻击，并在加载每个线程之前检查访问权限。请在服务器上构建 `context`。

## TypeScript

从需要身份验证的路由返回 Fetch 响应。例如，在 Hono 中使用中间件提供的上下文。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context'), storage: c.get('storage') }))
```

对于 JSON 响应，如果在下发前或下发期间中止 Fetch 请求，请求可能会被拒绝，拒绝原因由中止信号提供。重试写入之前，请先恢复待处理的变更操作。

在 Workers 上，包的 `workerd` 条件会选择静态导入 Wasm。手动打包时，请启用该条件，并将导入的 `.wasm` 作为已编译模块包含在内。

## Python

在需要身份验证的 ASGI HTTP 路由中，将请求和调用者的上下文传给智能体。

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

## 请求

设置 `Content-Type: application/json`。发送不超过 64 KiB 的 UTF-8 JSON。仅使用下列字段，原样传回 ID。两个 SDK 都会像 JavaScript 的 `String.trim()` 一样去除问题两端的空白，并拒绝空问题。

| 请求 | JSON 请求体 |
| --- | --- |
| 提问 | `{ "question": "A table for four?" }` |
| 继续对话 | `{ "threadId": "...", "question": "How about six?" }` |
| 恢复 | `{ "threadId": "...", "restore": true }` |
| 批准 | `{ "actionId": "...", "action": "approve" }` |
| 拒绝 | `{ "actionId": "...", "action": "reject" }` |

将显示的方案 ID 用作 `actionId`。用户明确选择后，将 `action` 设为 `"approve"` 或 `"reject"`。客户端不能提供上下文或支出上限。

## 响应

不使用存储时，成功的读取会返回 `status`，答复位于 `output` 中。

```json
{"status":"completed","output":"19:00"}
```

使用存储时，即使只进行读取，`handle` 也会在线程保存后返回 `threadId`。追问时请发送该 UUID。如果第一轮在保存前停止，重试时请省略 ID。

对于支持变更操作的智能体，使用 `restore` 和相同的 UUID 恢复方案或回执。只读智能体会以 `thread_conflict` 拒绝恢复请求。若 `threadId` 不是 UUID，会在开始流式传输前返回 HTTP 400。

### 等待审批

当 `status` 为 `pending` 时，显示摘要、变更内容、可能的警告和到期时间。保留显示的 `actionId` 供决策时使用。以下 [ASGI 示例](../../test/app_http.py)缩短了 ID。

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Seats?",
  "changes": { "guests": 4 },
  "warnings": ["Non-refundable"],
  "expiresAt": 1797927492855
}
```

### 审批后

只有 `executed` 才能确认写入。拒绝后返回 `rejected`。确认未写入时返回 `not_executed`。恢复有效但当前没有操作的线程时返回 JSON `null`。若为 `outcome_unknown`，重试前请核实原始回执。JSON 和 SSE 在待审批方案和恢复的回执中都包含 `actionId`。恢复丢失的答复时，请将其与提交的 ID 比较。

```json
{
  "status": "executed",
  "output": "Reserved 4",
  "threadId": "..."
}
```

## HTTP 状态码

收到 HTTP 200 时，检查 `status` 以区分答复、方案和回执。请求检查在流式传输开始前完成。

| 状态码 | 含义 | 适用格式 |
| --- | --- | --- |
| 400 | JSON 或消息字段无效，包括问题为空的情况 | JSON 和 SSE |
| 405 | 使用了 POST 以外的方法 | JSON 和 SSE |
| 406 | `Accept` 既不接受 JSON，也不接受 SSE | JSON 和 SSE |
| 409 | `thread_conflict` | JSON |
| 413 | 请求体超过 64 KiB | JSON 和 SSE |
| 415 | 不支持的 `Content-Type` | JSON 和 SSE |
| 422 | `limit` 或 `max_steps` | JSON |
| 500 | 本轮处理或分派失败 | JSON |

收到 422 时，先调整请求或预算再重试。本轮已达到处理上限，等待速率限制重置无法解决问题。请求体超过 64 KiB 时，仍会在本轮开始前返回 413。

[轮次停止](recovery.md#stopped-turns)时返回 JSON 对象，例如 `{"error":"thread_conflict"}`、`{"error":"limit","limitReason":"token_budget"}`、`{"error":"max_steps"}` 或 `{"error":"error"}`。对于 `limit`，`limitReason` 可以是 `request_size`、`token_budget`，也可以省略。500 响应会省略内部详细信息。400 和 413 等请求错误的响应体为空。

## 流式传输

发送 `Accept: text/event-stream` 可接收进度更新和最终回复。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。以下是一个简单的交互示例。

```text
event: progress
data: "generate"

event: result
data: {"status":"completed","output":"19:00"}
```

流式传输开始后，HTTP 状态始终为 200。请处理两种终止事件。成功的 `result` 包含与上文相同的 JSON。`error` 事件携带与 JSON 响应相同的错误对象，其中包含可用的限制原因。

断开连接后，客户端停止等待。对于 Fetch 和 ASGI，如果下发前取消请求，就能阻止写入。一旦开始执行，服务器就会继续处理，直至保存回执。如果进程关闭或存储失败，结果仍可能不确定。提出另一项变更之前，请先[恢复结果不确定的写入](recovery.md)。

## 限制

运行时将问题限制为 16 KiB，添加附件前序列化的模型请求限制为 64 KiB。请在宿主中限制附件。有关限制详情和 token 数量，请查看[轮次日志](context.md#limits)。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。每次生成和审核都计入预算。设置预算后，如果预算耗尽，或提供商未报告 token 数量，或报告的数量为负数、小数或超出安全整数范围，下一次模型请求就会被阻止。单次答复可能超出剩余额度。
