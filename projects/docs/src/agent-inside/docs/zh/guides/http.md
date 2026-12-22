---
title: "HTTP"
sourceRevision: bc950d3d0e9db92380f61fb0f3212a8988eb9b5d3f18b35e9f662303d09dd04c
---

使用一条需要身份验证的 POST 路由。TypeScript 中返回 `agent.handle(request, { context })`。Python 中在 ASGI HTTP 路由里用 await 调用 `agent.handle(scope, receive, send, context=context)`。在限定作用域的存储中加载线程前，逐一核实当前所有者是否有权访问该线程。宿主负责身份验证和 CSRF 防护。跨请求重新打开线程需要配置存储。

## TypeScript

对于 Workers 上的 Hono 应用，请将智能体挂载到需要身份验证的路由中。使用 `app.post('/chat', c => agent.handle(c.req.raw))`。包的 `workerd` 条件会选择静态导入 Wasm 的方式。如果手动打包，请启用该条件，并将导入的 `.wasm` 作为已编译模块打包。

## Python

JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

## 请求

请发送不超过 64 KiB 的 UTF-8 JSON。请求体过大时返回 413。若消息无效，则在开始流式传输前返回 400。只使用下列字段，并原样传回 UUID。两个 SDK 都会像 JavaScript 的 `String.trim()` 一样去掉问题首尾的空白字符，并拒绝空问题。

| 请求 | JSON 请求体 |
| --- | --- |
| 提问 | `{ "question": "A table for four?" }` |
| 继续对话 | `{ "threadId": "...", "question": "How about six?" }` |
| 恢复 | `{ "threadId": "...", "restore": true }` |
| 提交决定 | `{ "threadId": "...", "actionId": "...", "approved": true }` |

使用返回的 `threadId`。如果首次请求在保存任何数据之前停止，请在重试时省略 ID。只有存在待处理的中断时，JSON 和 SSE 才会在顶层公开操作 ID。将决定绑定到界面显示的方案。客户端不能提供上下文或消费上限。

## 流式传输

请求 `text/event-stream` 可先接收进度，再接收结果。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。若两种格式都不可接受，则在运行智能体前返回 406。断开连接后会停止等待回答。使用 Fetch 时，若在调度前取消请求，则不会写入。一旦开始执行，服务器仍会记录回执。如果写入结果不明确，务必先恢复原操作，再提供新的变更方案。

## 限制

Rust 将问题限制在 16 KiB 以内，添加附件前序列化后的模型请求不得超过 64 KiB。请在宿主中实施附件限制。参见[模型](../README.md#models-and-structured-output)。

宿主可以为每个请求设置 `tokenBudget` 或 `token_budget`。如果提供方返回用量信息，SDK 会报告 `totalTokens` 或 `total_tokens`。每次生成和审核都计入用量。设置预算后，如果预算耗尽，或者提供方报告的 token 数量缺失、为负数、含小数或超出安全整数范围，SDK 将阻止下一次模型请求。单次响应的用量可能会超过剩余额度。
