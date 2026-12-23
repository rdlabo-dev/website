---
title: "TypeScript 预览与审批"
sourceRevision: 3cb4edf86464c85287868f2c26024ea79f2178613313284af9a01e3513868a9e
---

如果希望 SDK 暂停执行以等待审批并重新核对方案，请使用线程。表单可以调用为聊天和 MCP 注册的同一变更操作。

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview: false`。

如需[诊断信息](../guides/context.md#observing-calls)，请在每次直接调用变更操作时传入 `logger`，包括批准、拒绝和 `restore`。SDK 不会将它与方案一起保存。

[运行完整的预订示例](../../examples/typescript/booking.mts)时，使用命令 `node booking.mts`。请先完成[快速入门中的配置](README.md)。输入 `Approve` 或 `Reject` 查看写入次数。示例在单个顺序执行的会话中将一位客人的预订保存在内存中。

## 定义变更操作

预览应返回以下字段。序列化后的方案不得超过 16 KiB。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `revision` | string | 是 | — | 涵盖所有重要条款的非空白私有版本。提交时再次检查。 |
| `summary` | string | 是 | — | 拟议变更的非空白说明。 |
| `changes` | 对象 | 是 | — | 显示变更效果的非空公开字段。 |
| `warnings` | 字符串列表 | 否 | 无 | 征求决定前显示每条警告。 |

在 `booking.ts` 中，使用 SDK 提供的包装方式将应用的 `Booking` 服务封装为工具，所用函数为 `tool`。此预订接受一至四位客人。应用将已通过身份验证的服务作为 `context` 传入。`context.quote(4)` 计算变更结果但不保存。请将 `revision` 保密，向客人展示摘要和变更内容。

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
import type { Booking } from './booking-service'

export const updateBooking = tool({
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
```

在本例中，你定义 `updateBooking`。SDK 添加 `updateBooking.restore()` 以读取已保存的方案或回执。工具 ID `booking.update` 保持不变。重新打开已保存的线程时，请保留原注册名称。线程中的每份方案都有自己的 `actionId`，并携带获批的 `revision`。

此处理程序需要获批的修订版本。支持立即执行的处理程序必须能处理两个字段均缺失的情况。

提交时，`context.change` 必须在同一次原子操作中检查访问权限和用餐人数、核对获批的修订版本，并确保每个操作 ID 最多保存一次。

## 线程存储

| 方法 | 返回值 | 职责 |
| --- | --- | --- |
| `withLock(id, work)` | 任务结果的 Promise | 使各工作进程对此线程的任务串行执行。 |
| `load(id)` | 解析为字符串或 `undefined` 的 Promise | 读取已保存的快照或表明是新线程。 |
| `save(id, data)` | `Promise<void>` | 返回前提交快照字符串。 |

审批请使用持久化存储。这里的 `db` 是应用的数据库适配器，访问范围已限定为通过身份验证的所有者和相应预订。以下示例方法将快照存储为 JSON 文本。

```ts
import type { ThreadStorage } from '@agent-inside/core'
import { db } from './database'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

执行变更操作前先提交执行权声明。若用一个事务覆盖整个持锁期间，就会延迟这次提交。

设置 `version` 来标识已存储的契约。已保存操作的含义发生变化时，请更新版本。

## 将变更操作作为函数调用

将决定传回同一函数，并提供最新的已验证上下文以及限定为同一客人的存储。

```ts
import { updateBooking } from './booking'

let result = await updateBooking({ guests: 4 }, { context, storage })
```

接下来由应用处理。本地模块 `booking-ui` 显示方案并等待客人做出决定。选择**批准**时返回 `true`，选择**拒绝**时返回 `false`，关闭对话框时返回 `undefined`。将[线程和操作 ID](../guides/recovery.md) 保存在已授权的会话中。本例在同一会话内运行。跨请求时，请为每次决策重建 `context` 和 `storage`。

```ts
import { confirmBookingChange } from './booking-ui'

while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await updateBooking({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

如果价格发生变化，请显示新条款并重新征求决定。函数默认使用工具 ID 作为契约版本。若设置了 `version`，请在审核、决策和调用 `updateBooking.restore` 时传入相同的值。

## 从表单请求审批

调用[预订操作](#define-an-action)时，请传入表单中的人数（`guests`）。点击**审核**时，仅传入编辑过的业务字段。待用户明确选择后，在经过身份验证的宿主中构造决策选项。切勿将请求体或模型输出直接转发为选项。操作 ID 只用于标识方案，不授予任何权限。

```ts
let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

将线程 ID 和显示的操作 ID 保存在已授权的会话中。使用[上面的函数](#call-an-action-as-a-function)提交决定。内置聊天处理程序接收聊天请求。表单可以使用自己的路由，无需模型。

### 设置审批时限

方案默认在 **15 分钟**后过期。要将时限设为五分钟，请传入 `approvalTimeoutMs: 5 * 60 * 1000`，
与 `context` 一起用于 `updateBooking`、`agent.run` 或宿主的 `handle` 选项。毫秒数必须是正整数。
请在提出方案时设置时限。决策时无法更改。
方案发出时开始计时。恢复方案不会改变截止时间。如果条款发生变化，新方案将沿用
相同的时限，并需要重新决策。下次运行会使用默认值，除非再次设置。

### 编辑方案

客人编辑人数时，从表单读取 `editedGuests`。提出新人数前，先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时获取编辑后的参数。

```ts
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

如果拒绝失败或结果不明，请停止操作并恢复原线程。提出新方案后，替换已授权会话中保存的线程 ID 并显示新方案。[将新决定发送给同一函数](#call-an-action-as-a-function)。

<a id="from-a-question-to-a-confirmed-change"></a>

## 从聊天请求审批

要回答“四个人要多少钱？”，请在注册变更操作时一并注册[价格查询](../../test/booking.ts)。模型可以查询价格而不创建方案。只有做决定的人才能看到审批预览。

使用已配置的模型和获授权的预订上下文。

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const initial = await agent.run('Change my booking to four.', { context, storage })
```

## 通过 MCP 请求审批

[在已通过身份验证的宿主中获取决定](mcp.md#approve-a-change-in-the-host)。复用工具、存储和契约版本。询问客人前，请保存线程 ID 和操作 ID，以便应用恢复已更改的方案或丢失的答复。

## 确认或拒绝

接着使用[聊天示例](#request-approval-from-chat)中的首个结果 `initial`。界面提供 `confirmBookingChange`，保存线程 ID 和显示的 `actionId` 以便[恢复](../guides/recovery.md)，显示变更对象、变更内容、警告和到期时间，并等待明确的同意或拒绝。批准时返回 `true`，拒绝时返回 `false`。其他任何值（包括客人关闭对话框时的 `undefined`）都会使方案保持待审批状态。

本例在同一个已通过身份验证的会话中运行。跨请求时，请为每次决策重建客人的上下文和限定范围的存储。

```ts
import { confirmBookingChange } from './booking-ui'

let result = initial
while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await agent.run({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

如果价格变化，下次预览将使用新的操作 ID。切勿沿用上次的决定。只有 `result.status === 'executed'` 才能确认变更已保存。

## 恢复结果不确定的写入

断开连接后，重新验证客人和预订并使用最新的上下文。表单使用 `updateBooking.restore`，聊天使用 `agent.restore`。先恢复已保存的线程，再考虑重试。

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

如果仍有待处理的预览，请对恢复的结果使用相同的决策循环。如果返回 `outcome_unknown`，请先[核实原始回执](../guides/recovery.md#verify-the-receipt)再提供其他变更选项。

## 将操作通知与聊天内容分开

当 `result.status` 为 `executed` 时，在界面显示确认信息，并从服务重新加载预订。若刷新失败，只重试读取。

## 在现有表单中起草变更

这里的 `form` 是应用的预订表单。用户可以先编辑建议值，再请求预览。不带工具的模型负责填写表单。表单使用编辑后的值直接调用函数。

只有在验证不会改变可编辑值时，才能复用输入模式。否则，请使用普通的表单模式，仅在提出变更时执行一次转换。

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## 延伸阅读

[存储与提交保证](../guides/approval.md#what-the-host-guarantees) · [恢复](../guides/recovery.md)

[计价](../../test/booking.ts) · [SQLite 存储](../../test/worker.mjs) · [表单审批](../../test/direct.mjs) · [应用流程](../../test/app-journeys.mjs)
