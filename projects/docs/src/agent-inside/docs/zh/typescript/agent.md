---
title: "智能体 · TypeScript"
sourceRevision: 1f3b7c528042069d7a0abe9ccad2c741f157e1506cdb8204f205faa31d1a7946
---

智能体使用模型回答问题并调用工具。这个示例使用[配置好的模型](models.md)和应用的 [tables 函数](README.md#read)。

## run

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four?')
if (result.finishReason === 'completed') console.log(result.text)
```

仅使用只读工具时，即使配置了存储，`run` 也不会创建线程。要复用应用的历史记录，请将获授权的问答对作为 `prior` 传入。

如果智能体包含变更操作，请提供存储和契约版本。每次调用 `agent.run` 都会创建线程，即使只是提问。仅凭一轮对话已完成，无法确认写入成功。请检查 `result.actionStatus`。

## thread

```ts
const thread = agent.thread()
await thread.run('A table for four?')
await thread.run('How about six?')
```

线程默认将历史记录保存在内存中。配置存储后，可以使用 `agent.thread({ id })` 重新打开线程。请将存储的作用域限定为已验证身份的所有者及其有权访问的资源，并在每次请求时重新构建上下文。[共享存储](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance)让其他实例也能从已保存的边界恢复。进行中的模型调用无法从中途恢复。

## 审批与恢复

对于变更操作，请将用户针对所显示方案作出的决定传给 `await thread.resume({ actionId, approved })`。如果回复丢失，请在重试前调用 `await thread.restore()`。[不使用模型的智能体](drafts.md#draft-a-change-in-an-existing-form)可以按名称提出操作，并通过 ID 重新打开相应线程。

## handle

`return agent.handle(request, { context })` 用于处理 Fetch 请求。[HTTP](../guides/http.md) 通过同一条需要身份验证的 POST 路由处理聊天、审批和恢复。

[TypeScript 参考](../api/@agent-inside.core.md#createagent) · [对话限制](../../BUILD.md#paging-and-conversation-limits)
