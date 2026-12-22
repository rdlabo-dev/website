---
title: "HTTP"
sourceRevision: 26a7412ef317111534f65ed6901fccd50298d5f267e124f4a7e18c38f4bbbf5f
---

用一条需要身份验证的 POST 路由处理新问题、追问、决定和恢复丢失回复的请求。要跨请求重新打开线程，请使用存储。

应用负责验证调用者身份、防范 CSRF 攻击，并在加载每个线程之前检查访问权限。请在服务器上构建 `context`。

## TypeScript

从需要身份验证的路由返回 Fetch 响应。例如，在 Hono 中使用中间件提供的上下文。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

在 Workers 上，包的 `workerd` 条件会选择静态导入 Wasm。手动打包时，请启用该条件，并将导入的 `.wasm` 作为已编译模块包含在内。

## Python

在需要身份验证的 ASGI HTTP 路由中，将请求和调用者的上下文传给智能体。

```python
await agent.handle(scope, receive, send, context=context)
```

JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

## 请求

设置 `Content-Type: application/json`。发送不超过 64 KiB 的 UTF-8 JSON。请求体过大时返回 413。若消息无效，则在开始流式传输前返回 400。只使用下列字段，并原样传回 UUID。两个 SDK 都像 JavaScript 的 `String.trim()` 一样去除问题首尾的空白字符，并拒绝空问题。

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

## 流式传输

请求 `text/event-stream` 可先接收进度事件，再接收结果。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。若两种格式都不可接受，则在运行智能体之前返回 406。

断开连接后，客户端停止等待。在 Fetch 中，如果下发前取消请求，就能阻止写入。一旦开始执行，服务器仍会记录回执。提出另一项变更之前，请先[恢复结果不确定的写入](../concepts/recovery.md)。

## 限制

运行时将问题限制在 16 KiB 以内，添加附件前序列化后的模型请求不得超过 64 KiB。请在宿主中实施附件限制。参见[请求上下文](context.md#limits)。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。如果提供方返回用量信息，SDK 会报告 `totalTokens` 或 `total_tokens`。每次生成和审核都计入用量。设置预算后，如果预算耗尽，或提供方报告的 token 数量缺失、为负数、含小数或超出安全整数范围，SDK 就会阻止下一次模型请求。单次响应可能超出剩余额度。
