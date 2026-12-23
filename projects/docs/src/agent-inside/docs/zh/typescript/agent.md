---
title: "智能体 · TypeScript"
sourceRevision: ce339656d442783dde84ace43efa13cc62dac92999500fae147570ae92fd47bc
---

智能体让模型能够调用你的工具。在这里，模型从问题中提取用餐人数，`tables` 则提供可用时段。

## createAgent()

在服务器上设置 `OPENAI_API_KEY`。运行此示例会发出付费请求。

```sh
npm install @agent-inside/core @ai-sdk/openai zod
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.status === 'completed') console.log(result.output)
```

将代码保存为 `chat.mjs`，在 Node.js 24 上运行 `node chat.mjs`。回答应包括 19:00 和 20:00。

| 选项 | 使用场景 |
| --- | --- |
| `model` | 聊天时必需。表单直接调用变更操作。 |
| `tools` | 以工具名为键的对象。只提供该智能体需要的操作。 |
| `reviewer` | 默认由聊天模型审核调用。可以[选择其他模型](models.md#choose-a-separate-reviewer)。 |
| `version` | 标识已存储的契约。变更操作必须提供此项。 |

<a id="async-run"></a>

## async agent.run()

检查 `result.status` 以决定应用的下一步操作。

| 状态 | 处理方式 |
| --- | --- |
| `completed` | 读取 `result.output` 获取答复或带类型的答案。 |
| `pending` | 显示方案并征求决定，条款变化后也要再次询问。 |
| `executed` | 显示 `output` 中的公开确认信息并重新加载记录。 |
| `rejected` | 用户已拒绝方案。保持记录不变。 |
| `not_executed` | 服务已确认没有写入。提出变更前先刷新数据。 |
| `outcome_unknown` | 重试前请[核实原始回执](../guides/recovery.md#verify-the-receipt)。 |

对可能失败的调用使用 `try/catch`。线程冲突、预算耗尽、达到步数上限或最终答复无效都会引发标准的 `Error` 异常。详情请查看[轮次日志](../guides/context.md#observing-calls)。应用异常会向上传播。若答复丢失，请先恢复线程再尝试其他写入。

<a id="thread"></a>

## 追问

传入 `storage` 即可保存对话，包括只读轮次。开始对话时省略 `threadId`。追问时，传入 `threadId` 中返回的 UUID。每次调用都要将存储范围限定为已通过身份验证的用户和对应资源。只有工具和上下文也遵守该范围时，共享智能体才是安全的。

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

如果只有一轮只读操作，请省略 `storage`。如果应用自行管理历史记录，可以将问答对作为 `prior` 传入。这些问答对仅供首轮使用。使用存储时，SDK 会保存新问题和答复，不会将传入的问答对复制到线程中。使用 `threadId` 追问时会读取线程自身的历史记录，不能传入 `prior`。

## 审批与恢复

如果在运行时组装工具且注册表中可能包含变更操作，请设置 `version` 并传入限定范围的存储。同一个智能体可以接收决定并恢复方案。没有变更操作的工作进程会在打开存储前拒绝这两种操作。

执行[变更操作](approval.md#define-an-action)时，每次请求都要传入获授权的上下文和存储。显示完整预览，然后将用户明确做出的决定与其看到的 ID 一并发送。若答复丢失，请用 `agent.restore` 读取最近保存的状态。

```ts
const result = await agent.run(message, { context, storage })
if (result.status === 'pending') {
  const approved = await confirmInApp(result)
  const decision = approved ? { approve: result.actionId } : { reject: result.actionId }
  return agent.run({ ...decision, context, storage })
}
```

使用 `agent.run(question, { threadId, context, storage })` 追问，使用 `agent.restore(threadId, { context, storage })` 恢复。

如果结果不确定，请[核实原始回执](../guides/recovery.md#verify-the-receipt)。

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context, storage })` 处理 Fetch 请求。聊天、审批和恢复共用一个 [HTTP 端点](../guides/http.md)。决策和恢复不会调用模型。

[TypeScript 参考](../reference/@agent-inside.core.md#createagent) · [上下文与历史记录](../guides/context.md) · [文件与带类型的回复](inputs.md)
