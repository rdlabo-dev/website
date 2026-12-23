---
title: "智能体 · TypeScript"
sourceRevision: 021fc13b80b83b558003188936b3b63b5cda0cdaaa88c811b9ab1b514c1e16f5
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

答复应包含 19:00 和 20:00。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | [聊天模型](models.md) | 是 | — | 生成答复或提出调用建议。 |
| `tools` | 按名称索引的工具映射 | 否 | 空 | 仅注册该智能体需要的操作。 |
| `reviewer` | [审核器](models.md#choose-a-separate-reviewer) | 否 | 模型的审核器或模型本身 | 审核拟议的调用。 |
| `version` | string | 有变更操作时 | 无 | 标识已保存的契约。 |
| `logger` | [日志记录器](../guides/context.md#observing-calls) | 否 | 无 | 记录诊断信息。 |

<a id="async-run"></a>

## async agent.run()

传入问题，必要时传入选项对象。参阅[上下文与历史记录](../guides/context.md)了解模型可见的信息。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `question` | string | 提问时 | — | 用户消息。 |
| `context` | 应用定义 | 工具需要时 | 无 | 提供当前权限和服务。 |
| `storage` | [线程存储](approval.md#thread-storage) | 变更操作或已保存线程 | 无 | 在当前调用者的范围内保存轮次。 |
| `threadId` | UUID 字符串 | 追问时 | 有存储时创建新线程 | 继续已保存的对话。 |
| `prior` | 字符串对 | 否 | 空 | 为首轮提供初始问答。 |
| `instructions` | string | 否 | 无 | 应用为本轮提供的可信指导。 |
| `ephemeral` | JSON 对象 | 否 | 无 | 本轮模型可见的事实。 |
| `files` | [附件](inputs.md#files) | 否 | 空 | 按顺序发送文件。 |
| `output` | 对象模式 | 否 | 文本 | 请求[带类型的答复](inputs.md#output)。 |
| `onProgress` | 回调 | 否 | 无 | 接收 `generate`、`review` 或 `read`。 |
| `tokenBudget` | 整数 | 否 | 无自定义预算 | 限制生成和审核使用的 token 数。 |
| `preview` | Boolean | 否 | `true` | 要求人工审批。只有宿主可以更改。 |
| `approvalTimeoutMs` | 整数 | 否 | 900000 | 每份方案的有效期，以毫秒计，必须为正数。 |
| `signal` | AbortSignal | 否 | 无 | 请求取消。 |

### 决策

省略问题。仅传入这些字段、范围不变的 `storage`、最新的 `context` 和可选的 `signal`。参阅[审批与恢复](#approval-and-recovery)。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `actionId` | string | 是 | — | 使用已显示方案的 ID。 |
| `action` | string | 是 | — | 做出选择后发送 `approve` 或 `reject`。 |

### 结果

检查 `result.status` 以决定应用的下一步操作。

| 状态 | 处理方式 |
| --- | --- |
| `completed` | 读取 `result.output` 获取答复或带类型的答案。 |
| `pending` | 显示方案并征求决定，条款变化后也要再次询问。 |
| `executed` | 显示 `output` 中的公开确认信息并重新加载记录。 |
| `rejected` | 用户已拒绝方案。保持记录不变。 |
| `not_executed` | 服务已确认没有写入。提出变更前先刷新数据。 |
| `outcome_unknown` | 重试前请[核实原始回执](../guides/recovery.md#verify-the-receipt)。 |

| 属性 | 类型 | 可用条件 |
| --- | --- | --- |
| `status` | string | 始终存在。参阅上文的六种状态。 |
| `threadId` | string | 为存储返回线程 ID 时。 |
| `output` | 文本或带类型的答复 | `completed` 提供答复。`executed`、`rejected` 和 `not_executed` 提供回执文本。 |
| `actionId` | string | 待审批方案或回执。 |
| `toolId` | string | 仅限待审批方案。标识变更操作定义。 |
| `summary` | string | 仅限待审批方案。 |
| `changes` | 对象 | 仅限待审批方案。 |
| `warnings` | 字符串列表 | 待审批方案的可选字段。 |
| `expiresAt` | 整数 | 仅限待审批方案。以毫秒计的 Unix 时间。 |

捕获 `AgentError`（来自 `@agent-inside/core`）并检查 `reason` 和 `limitReason`。应用异常单独传播。重试写入前，请[选择恢复措施](../guides/recovery.md#stopped-turns)。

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

使用[已配置预订操作的智能体](approval.md#request-approval-from-chat)。应用负责提供已通过身份验证的客人的 `context` 和限定范围的 `storage`。

```ts
const initial = await agent.run('Change my booking to four.', { context, storage })
```

当 `initial.status` 为 `pending` 时，应用需要用户做出决定。请显示变更对象、变更内容、警告和到期时间，并保存线程和操作 ID 以便恢复。等待客人选择**批准**或**拒绝**。关闭对话框后方案仍待审批。

客人做出选择后，重新获取对同一预订的访问权限并[提交决定](approval.md#confirm-or-decline)。请使用 `agent.run({ actionId, action, context, storage })`。如果条款变化，请显示新方案并等待重新决策。只有 `executed` 才能确认写入。

使用 `agent.run(question, { threadId, context, storage })` 追问，使用 `agent.restore(threadId, { context, storage })` 恢复。

恢复时仅使用线程 ID、`context` 和 `storage`。返回当前方案、回执、未知结果，若无操作则返回 `null`。

如果结果不确定，请[核实原始回执](../guides/recovery.md#verify-the-receipt)。

<a id="async-handle"></a>

## async agent.handle()

聊天、审批和恢复共用一个 [HTTP 端点](../guides/http.md)。决策和恢复不会调用模型。

`return agent.handle(request, { context, storage })` 接收 Fetch 的 `request` 并返回 `Promise<Response>`。

宿主选项为 `context`、`storage`、`instructions`、`ephemeral`、`tokenBudget`、`preview` 和 `approvalTimeoutMs`，[默认值与提问时相同](#async-run)。

[TypeScript 参考](../reference/@agent-inside.core.md#createagent) · [上下文与历史记录](../guides/context.md) · [文件与带类型的回复](inputs.md)
