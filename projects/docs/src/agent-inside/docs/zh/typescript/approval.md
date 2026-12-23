---
title: "TypeScript 预览与审批"
sourceRevision: 41c26a61889ef64f6c2281595457984d780ec4f3888c6916db2fc5f81afeae92
---

如果希望 SDK 暂停执行以等待审批并重新核对方案，请使用线程。表单可以调用为聊天和 MCP 注册的同一变更操作。

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview: false`。

如需[诊断信息](../guides/context.md#observing-calls)，请在每次直接调用变更操作时传入 `logger`，包括批准、拒绝和 `restore`。SDK 不会将它与方案一起保存。

## 定义变更操作

这项预订接受一至四位客人。这里的 `context` 是经过身份验证的预订服务（`Booking`）。`quote(4)` 计算变更结果但不保存。请将 `revision` 保密，向客人展示摘要和变更内容。

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```ts
import { tool, type ToolContext } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    if (!actionId) throw new Error('Approval required')
    return context.change(guests, revision, actionId)
  },
})

const bookingTools = { update }
```

工具 ID `booking.update` 保持不变。线程中的每份方案都有自己的 `actionId`，并携带获批的 `revision`。

此处理程序需要获批的修订版本。支持立即执行的处理程序必须能处理两个字段均缺失的情况。

提交时，`change` 必须在同一次原子操作中检查访问权限和用餐人数、核对获批的修订版本，并确保每个操作 ID 最多保存一次。

## 线程存储

审批请使用持久化存储。这里的 `db` 是应用的数据库适配器，访问范围已限定为通过身份验证的所有者和相应预订。以下示例方法将快照存储为 JSON 文本。

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

SDK 将一个无需解析的字符串传给 `save`。对于新线程，应返回 `undefined` 作为 `load` 的结果。所有工作进程必须共用每个线程的排他锁。每次保存都必须在返回前提交，包括执行变更操作前保存的执行权声明。若用一个事务覆盖整个持锁期间，就会延迟这次提交。

设置 `version` 来标识已存储的契约。已保存操作的含义发生变化时，请更新版本。

## 将变更操作作为函数调用

将决定传回同一函数，并提供最新的已验证上下文以及限定为同一客人的存储。

```ts
let result = await update({ guests: 4 }, { context, storage })
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = approved
    ? await update({ approve: result.actionId, context, storage })
    : await update({ reject: result.actionId, context, storage })
}
```

如果价格发生变化，请显示新条款并重新征求决定。函数默认使用工具 ID 作为契约版本。若设置了 `version`，请在审核、决策和调用 `update.restore` 时传入相同的值。

## 从表单请求审批

点击**审核**时，仅传入编辑过的业务字段。待用户明确选择后，在经过身份验证的宿主中构造决策选项。切勿将请求体或模型输出直接转发为选项。操作 ID 只用于标识方案，不授予任何权限。

```ts
let offer = await update({ guests: form.values().guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

将线程 ID 和显示的操作 ID 保存在已授权的会话中。使用[上面的函数](#call-an-action-as-a-function)提交决定。内置聊天处理程序接收聊天请求。表单可以使用自己的路由，无需模型。

### 设置审批时限

方案默认在 **15 分钟**后过期。要将时限设为五分钟，请传入 `approvalTimeoutMs: 5 * 60 * 1000`，
与 `context` 一起用于 `update`、`agent.run` 或宿主的 `handle` 选项。毫秒数必须是正整数。
请在提出方案时设置时限。决策时无法更改。
方案发出时开始计时。恢复方案不会改变截止时间。如果条款发生变化，新方案将沿用
相同的时限，并需要重新决策。下次运行会使用默认值，除非再次设置。

### 编辑方案

要放弃现有方案并审核修改，请先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时获取编辑后的参数。

```ts
if (offer.status === 'pending') {
  const discarded = await update({ reject: offer.actionId, context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await update({ guests: form.values().guests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

如果拒绝失败或结果不明，请停止操作并恢复原线程。提出新方案后，替换已授权会话中保存的线程 ID，并[重新征求决定](#confirm-or-decline)。

<a id="from-a-question-to-a-confirmed-change"></a>

## 从聊天请求审批

要回答“四个人要多少钱？”，请在注册变更操作时一并注册[价格查询](../../test/booking.ts)。模型可以查询价格而不创建方案。只有做决定的人才能看到审批预览。

使用已配置的模型和获授权的预订上下文。
```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, version: 'booking-v1' })
const offer = await agent.run('Change my booking to four.', { context, storage })
```

## 通过 MCP 请求审批

[在已通过身份验证的宿主中获取决定](mcp.md#approve-a-change-in-the-host)。复用工具、存储和契约版本。询问客人前，请保存线程 ID 和操作 ID，以便应用恢复已更改的方案或丢失的答复。

## 确认或拒绝

对于表单，请将下例中的 `agent.run` 替换为 `update`。在聊天中，`confirmInApp` 由你的界面实现。显示变更对象、变更内容、警告和到期时间。每个方案都要等待明确的同意或拒绝。每次请求都要重新构建经过身份验证的上下文。将显示的 `actionId` 与线程 ID 一起保存，以便[恢复](../guides/recovery.md)。

```ts
let result = offer
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = await agent.run(approved ? { approve: result.actionId, context, storage } : { reject: result.actionId, context, storage })
}
```

如果价格变化，下次预览将使用新的操作 ID。切勿沿用上次的决定。只有 `result.status === 'executed'` 才能确认变更已保存。

## 恢复结果不确定的写入

断开连接后，重新验证客人和预订并使用最新的上下文。表单使用 `update.restore`，聊天使用 `agent.restore`。先恢复已保存的线程，再考虑重试。

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

如果仍有待处理的预览，请对恢复的结果使用相同的决策循环。如果返回 `outcome_unknown`，请先[核实原始回执](../guides/recovery.md#verify-the-receipt)再提供其他变更选项。

## 将操作通知与聊天内容分开

仅当结果为 `executed` 时才显示成功。如果刷新记录失败，只重试读取。

```ts
if (result.status === 'executed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## 在现有表单中起草变更

用户可以先编辑建议值，再请求预览。不带工具的模型负责填写表单。表单使用编辑后的值直接调用函数。

只有在验证不会改变可编辑值时，才能复用输入模式。否则，请使用普通的表单模式，仅在提出变更时执行一次转换。

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## 延伸阅读

[存储与提交保证](../guides/approval.md#what-the-host-guarantees) · [恢复](../guides/recovery.md)

[计价](../../test/booking.ts) · [SQLite 存储](../../test/worker.mjs) · [表单审批](../../test/direct.mjs) · [应用流程](../../test/app-journeys.mjs)
