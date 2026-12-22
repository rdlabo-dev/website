---
title: "通过 HTTP 聊天"
sourceRevision: 1d29d093f5a4c648c1846a2acbb6c91990e162ada15a698c81412e6a83a5e960
---

用一条需要身份验证的 POST 路由处理新问题、追问、决定和恢复丢失回复的请求。要跨请求继续对话，请在 [TypeScript](../typescript/approval.md#thread-storage) 或 [Python](../python/approval.md#thread-storage) 中配置线程存储。

应用负责验证调用者身份、防范 CSRF 攻击，并在加载每个线程之前检查访问权限。请在服务器上构建 `context`。

## TypeScript

从需要身份验证的路由返回 Fetch 响应。例如，在 Hono 中使用中间件提供的上下文。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

对于 JSON 响应，如果在下发前或下发期间中止 Fetch 请求，请求可能会被拒绝，拒绝原因由中止信号提供。重试写入之前，请先恢复待处理的变更操作。

在 Workers 上，包的 `workerd` 条件会选择静态导入 Wasm。手动打包时，请启用该条件，并将导入的 `.wasm` 作为已编译模块包含在内。

## Python

在需要身份验证的 ASGI HTTP 路由中，将请求和调用者的上下文传给智能体。

```python
await agent.handle(scope, receive, send, context=context)
```

JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

## 请求

设置 `Content-Type: application/json`。发送不超过 64 KiB 的 UTF-8 JSON。只使用下列字段，并原样传回 UUID。两个 SDK 都像 JavaScript 的 `String.trim()` 一样去除问题首尾的空白字符，并拒绝空问题。

| 请求 | JSON 请求体 |
| --- | --- |
| 提问 | `{ "question": "A table for four?" }` |
| 继续对话 | `{ "threadId": "...", "question": "How about six?" }` |
| 恢复 | `{ "threadId": "...", "restore": true }` |
| 提交决定 | `{ "threadId": "...", "actionId": "...", "approved": true }` |

将每个决定绑定到屏幕上显示的方案。客户端无法提供上下文或设置费用上限。

## 响应

未配置存储时，读取操作可以只返回回答和结束原因。

```json
{"finishReason":"completed","text":"19:00"}
```

配置存储后，线程一经保存，`handle` 就会返回 `threadId`，即使只是读取也是如此。追问时请带上该 ID。如果首轮在保存前停止，重试时请省略 ID。

### 等待审批

显示完整的 `interrupt`，并保留顶层的 `actionId` 以便提交决定。以下 [ASGI 示例](../../test/app_http.py)缩短了 ID。

```json
{
  "finishReason": "interrupted",
  "text": null,
  "threadId": "...",
  "totalTokens": 8,
  "actionId": "...",
  "interrupt": {
    "summary": "Seats?",
    "changes": { "guests": 4 },
    "expiresAt": 1797927492855
  }
}
```

### 审批后

通过 `actionStatus` 确认写入是否成功。只有在等待决定时，JSON 和 SSE 才会包含 `actionId`。

```json
{
  "finishReason": "completed",
  "text": "Reserved 4",
  "threadId": "...",
  "totalTokens": 0,
  "actionStatus": "completed"
}
```

## HTTP 状态码

即使收到 HTTP 200，也要检查 `finishReason`。本轮对话可能暂停等待审批，也可能因错误而结束。请求检查在流式传输开始前完成。

| 状态码 | 含义 | 适用格式 |
| --- | --- | --- |
| 400 | JSON 或消息字段无效，包括问题为空的情况 | JSON 和 SSE |
| 405 | 使用了 POST 以外的方法 | JSON 和 SSE |
| 406 | `Accept` 既不接受 JSON，也不接受 SSE | JSON 和 SSE |
| 409 | `thread_conflict` | JSON |
| 413 | 请求体超过 64 KiB | JSON 和 SSE |
| 415 | 不支持的 `Content-Type` | JSON 和 SSE |
| 429 | 达到运行时限制（`limit`） | JSON |
| 500 | 分派请求时发生未捕获的错误 | JSON |

表中只有 409 和 429 的响应包含 JSON 正文。其余所列错误的响应正文均为空。

## 流式传输

发送 `Accept: text/event-stream` 可接收进度更新和最终回复。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。以下是一个简单的交互示例。

```text
event: progress
data: "generate"

event: result
data: {"finishReason":"completed","text":"19:00"}
```

流式传输开始后，状态码始终为 200。请检查 `finishReason` 字段（位于 `result` 事件中），确认是否出现 `thread_conflict` 或 `limit`。如果分派请求时发生未捕获的错误，系统会发出 `error` 事件，携带 `{"finishReason":"error"}`，取代 `result` 事件。

断开连接后，客户端停止等待。对于 Fetch 和 ASGI，如果下发前取消请求，就能阻止写入。一旦开始执行，服务器就会继续处理，直至保存回执。如果进程关闭或存储失败，结果仍可能不确定。提出另一项变更之前，请先[恢复结果不确定的写入](recovery.md)。

## 限制

运行时将问题限制在 16 KiB 以内，添加附件前序列化后的模型请求不得超过 64 KiB。请在宿主中实施附件限制。参见[请求上下文](context.md#limits)。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。如果有用量信息，两种语言的 HTTP 响应都会使用 `totalTokens`。每次生成和审核都计入用量。设置预算后，如果预算耗尽，或提供方报告的 token 数量缺失、为负数、含小数或超出安全整数范围，SDK 就会阻止下一次模型请求。单次响应可能超出剩余额度。
