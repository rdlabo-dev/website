---
title: "从浏览器聊天"
sourceRevision: 9a830b999a996a3c5bb130cc9363a2637b7c1c6fbd434bccfd6f6fe745fa7fad
---

用一条经过身份验证的 POST 路由提问、追问、批准或拒绝提案，以及恢复丢失的答复。配置线程存储以在请求间保留对话。

- [TypeScript](../typescript/storage.md)
- [Python](../python/storage.md)

验证调用者身份，保护路由免受 CSRF 攻击，加载每个线程前检查访问权限。在服务器上构建 `context`。

## TypeScript

使用 Hono 中间件验证的用户身份以及仅限该用户的存储。为 `agent` 配置余位查询工具。要支持修改预订，请为同一智能体配置[需要审批的工具和契约版本](../typescript/approval.md#request-approval-in-chat)。在 `Context` 类型中包含预订和用户权限。

```ts
app.post('/chat', c => {
  const context: Context = c.get('context')
  const storage = c.get('storage')
  return agent.handle(c.req.raw, { context, storage })
})
```

在 Workers 上，包的 `workerd` 条件选择静态 Wasm 导入。手动打包时，启用此条件并将导入的 `.wasm` 文件作为编译模块包含在内。

## Python

在已通过身份验证的 ASGI HTTP 路由中，将请求和调用者上下文传给智能体。

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

## 发送请求

从浏览器向同一 `/chat` 路由发送 JSON。HTTP 请求成功时，`send()` 原样返回结果。调用者决定显示答复还是征求决定。请添加应用防御 CSRF 所用的请求头。

```js
class ChatHttpError extends Error {
  constructor(status) {
    super('Chat request failed (' + status + ')')
    this.status = status
  }
}

async function send(body, signal) {
  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    throw new ChatHttpError(response.status)
  }
  return response.json()
}
```

## 提问

默认情况下，首次提问时省略线程 ID。要[恢复丢失的首次答复](../reference/http.md#requests)，请先生成并保存 UUID，再通过 `newThreadId` 发送。收到答复后，将 `threadId` 与当前对话一起保存。

```js
const first = await send({ question: 'Can you seat four tonight?' })
if (first.status === 'completed') {
  console.log(first.output) // 19:00 和 20:00 有空桌。
}
```

### 继续对话

每次追问都发送相同的 ID。要开启新对话，再次省略它。

```js
if (first.status === 'completed' && first.threadId) {
  const next = await send({ question: 'What about six?', threadId: first.threadId })
  if (next.status === 'completed') {
    console.log(next.output) // 20:00 有空桌。
  }
}
```

## 批准或拒绝提案

修改预订的请求会返回状态为 `pending` 的提案。在预订页面用浏览器提示框收集用户决定。如果用户关闭提示框，或输入的内容不是“approve”或“reject”，浏览器不会发送任何内容。

```js
function askDecision(offer) {
  const text = [
    offer.summary,
    JSON.stringify(offer.changes, null, 2),
    ...(offer.warnings ?? []),
    'Expires at ' + new Date(offer.expiresAt).toLocaleString(),
    'Type "approve" or "reject".',
  ].join('\n')
  const answer = window.prompt(text)
  if (answer === 'approve') {
    return 'approve'
  }
  if (answer === 'reject') {
    return 'reject'
  }
}
```

发送用户看到的提案 ID。若价格变化且再次返回 `pending`，请显示更新后的提案并重新征求决定。

```js
async function review(reply) {
  while (reply.status === 'pending') {
    const action = askDecision(reply)
    if (!action) {
      return reply
    }
    const { threadId, actionId } = reply
    try {
      reply = await send({ actionId, action })
    } catch (error) {
      if (error instanceof ChatHttpError && error.status < 500) {
        throw error
      }
      return checkDecision(threadId, actionId)
    }
    if (reply.status === 'outcome_unknown') {
      return checkDecision(threadId, actionId)
    }
  }
  return reply
}
```

## 恢复丢失的答复

收到 HTTP 409 后重新打开对话，收到 HTTP 403 后检查权限。两种情况都不要重发决定。如果断线或服务器错误导致结果不明，`checkDecision()` 会用发送决定前保存的线程 ID 检查原操作。请在用户会话中保存线程 ID 和提案 ID，以便关闭页面后恢复。

```js
async function checkDecision(threadId, actionId) {
  const saved = await send({ threadId, restore: true })
  if (saved?.status === 'pending') {
    return saved
  }
  const finalStates = ['executed', 'rejected', 'not_executed']
  if (saved?.actionId === actionId && finalStates.includes(saved.status)) {
    return saved
  }
  throw new Error('Check the original operation with the booking service.')
}
```

如果恢复的提案仍待审批，显示“打开提案”按钮。仅当用户选择该按钮时才将提案传给 `review()`。如果结果仍未知或属于另一提案，请用原提案 ID 在预订服务中查找回执。不要重发决定。

用这些函数请求修改预订。

```js
const offer = await send({ question: 'Change my booking to four guests.' })
const result = await review(offer)
if (result.status === 'executed') {
  console.log('Booking updated.', result.output)
} else if (result.status === 'rejected' || result.status === 'not_executed') {
  console.log('Booking unchanged.', result.output)
} else if (result.status === 'pending') {
  console.log('Waiting for approval.', result.summary)
} else if (result.status === 'completed') {
  console.log(result.output)
}
```

只有 `executed` 才能确认预订已变更。关闭提示框后，提案仍为 `pending`。

## 添加取消按钮

用以下代码替换追问示例。为每个问题创建一个 `AbortController`，将其 `signal` 作为第二个参数传给 `send()`。

```html
<button type="button" id="cancel">Cancel</button>
```

```js
const controller = new AbortController()
const cancel = document.querySelector('#cancel')
const abort = () => controller.abort()
cancel.addEventListener('click', abort)

try {
  if (first.status !== 'completed' || !first.threadId) {
    throw new Error('Check the first answer and thread ID.')
  }
  const followUp = await send({ question: 'What about six?', threadId: first.threadId }, controller.signal)
  if (followUp.status === 'completed') {
    console.log(followUp.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error.name !== 'AbortError') {
    throw error
  }
  console.log('Stopped waiting for the answer.')
} finally {
  cancel.removeEventListener('click', abort)
}
```

即使浏览器停止监听，服务器上已经开始的写入仍会继续。若预订变更或其他写入结果不明，重试前请[核实原操作](../reference/errors.md#when-the-outcome-is-unknown)。

[请求、响应、流式传输与限制](../reference/http.md)
