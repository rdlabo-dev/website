---
title: "智能体 · TypeScript"
sourceRevision: a038f392327cee1c906ab9d78a65e2ce5d35f3a4a686b0c8873745621d9d7401
---

智能体让模型能够调用你的工具。在这里，模型从问题中提取用餐人数，`tables` 则提供可用时段。

## createAgent()

在服务器上设置 `OPENAI_API_KEY`。运行此示例会发出付费请求。

```sh
npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4 zod@^4.5.4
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
if (result.finishReason === 'completed') console.log(result.text)
```

将代码保存为 `chat.mjs`，在 Node.js 24 上运行 `node chat.mjs`。回答应包括 19:00 和 20:00。

| 选项 | 使用场景 |
| --- | --- |
| `model` | 使用支持工具调用的模型。通过表单提出变更或恢复操作时，请省略此项。 |
| `tools` | 以工具名为键的对象。只提供该智能体需要的操作。 |
| `reviewer` | 默认由聊天模型审核调用。可以[选择其他模型](models.md#choose-a-separate-reviewer)。 |
| `storage` | 跨请求重新打开对话。变更操作需要持久化存储。 |
| `version` | 标识已存储的契约。变更操作必须提供此项。 |

<a id="async-run"></a>

## async agent.run()

运行一轮对话。使用回答前请检查 `result.finishReason`。

| 值 | 处理方式 |
| --- | --- |
| `completed` | 读取 `text` 或带类型的 `output`。对于写入，请检查 `result.actionStatus`。 |
| `interrupted` | 显示预览并等待决定。 |
| `outcome_unknown` 或 `thread_conflict` | 重试前检查已保存的状态。 |
| `limit`、`max_steps` 或 `error` | 处理本轮停止的情况，切勿假定任务已成功。 |

即使变更被拒绝，本轮对话也可以正常结束。只有 `actionStatus` 为 `completed` 时才能确认写入已完成。

<a id="thread"></a>

## agent.thread()

`agent.thread()` 用于开始对话。未配置模型的智能体只能重新打开已保存的对话。

### async thread.run()

追问时请使用同一线程。

```ts
const thread = agent.thread()
await thread.run('Which times are available for four tonight?')
const followUp = await thread.run('What about six?')
```

首次回答应包括 19:00 和 20:00。六人用餐则只有 20:00 可选。

### 何时保存线程？

| 调用 | 生命周期 |
| --- | --- |
| `agent.run` 只有读取操作 | 即使配置了存储也没有线程。要使用应用的历史记录，请将问答对作为 `prior` 传入。将 `prior` 传给 `thread.run` 会返回 `thread_conflict`。 |
| `thread.run` | 默认保存在内存中。配置存储后，可在以后重新打开对话。 |
| `agent.run` 有可用的变更操作 | 每次调用都创建新线程，即使只是提问。 |

使用 `agent.thread({ id })` 重新打开线程。将存储限定在已验证身份的所有者和资源范围内。每次请求都要重新构建获授权的工具和上下文。中断的模型调用无法从中断处继续。

## 审批与恢复

只有包含[变更操作](approval.md#define-an-action)的线程才支持这些方法。这里的 `context` 标识获授权的预订。

### async thread.resume()

提交用户的决定时，请一并传入用户所见方案的操作 ID。

```ts
const result = await thread.resume({ actionId, approved }, { context })
```

### async thread.restore()

回复丢失后，请先检查上次保存的状态，再重试变更。

```ts
const result = await thread.restore({ context })
```

如果结果不确定，请[核实原始回执](../guides/recovery.md#verify-the-receipt)。

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context })` 用于处理 Fetch 请求。使用同一个 [HTTP 端点](../guides/http.md)处理聊天、审批和恢复。如果未配置模型，端点仍能继续处理或恢复已保存的变更操作。提问时会返回 `thread_conflict`（JSON 响应的 HTTP 状态码为 409）。

[TypeScript 参考](../reference/@agent-inside.core.md#createagent) · [上下文与历史记录](../guides/context.md) · [文件与带类型的回复](inputs.md)
