---
title: "实现审批 · TypeScript"
sourceRevision: 6838647a6ba0717379bd2fb606b99f876b95dc70a67838d13748440a1cbaf9e4
---

变更操作可以从聊天或表单发起。两者都会生成一份方案，供用户在应用保存任何内容之前查看。

## 定义变更操作

这里的 `context` 是经过身份验证的预订服务（`Booking`）。`quote(4)` 计算变更结果但不保存。请将 `revision` 保密，向客人展示摘要和变更内容。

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
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute: ({ guests }, { context, revision, actionId }) =>
    context.change(guests, revision, actionId),
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

提交时，`change` 必须在同一次原子操作中检查访问权限、核对获批的修订版本，并确保每个操作 ID 最多保存一次。恢复时，`receipt` 返回匹配的回执；若写入已不可能提交，则返回 `not_executed`；若结果不确定，则返回 `unknown`。

## 从提问到确认变更

模型可以通过 `previewInChat` 请求估价。如果只有确认变更的人可以查看方案，请使用 `preview`。请使用持久化存储并为每个线程设置排他锁。实现 `withLock`、`load` 和 `save`。每次保存都必须在返回前提交。

显示报价。将客人的下一条消息作为 `guestMessage` 传入，然后在确认界面中显示由此产生的方案。将线程 ID 保存在获授权的会话中，并在重新打开时获取最新的上下文。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What if I changed my booking to four?', { context })
// 仅在显示报价并收到客人的下一条消息后执行
const offer = await thread.run(guestMessage, { context })

// 重新打开时，先由宿主确认客人有权使用保存的 ID
const reopened = agent.thread({ id: thread.id })
let result = await reopened.restore({ context })

if (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await reopened.resume({ actionId: result.actionId, approved }, { context })
}
if (result.actionStatus === 'completed') await context.receipt(result.actionId)
```

将决定绑定到屏幕上的操作 ID。若条款有变，请显示新预览并等待新的决定。如果回复丢失，请先恢复原线程，再提供重试选项。

## 在现有表单中起草变更

用户可以先编辑建议值，再请求预览。没有工具的模型负责填充表单，另一个没有模型的智能体负责根据编辑后的值提出变更。

只有在验证不会改变可编辑值时，才能复用输入模式。否则，请使用普通的表单模式，仅在提出变更时执行一次转换。

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// 用户点击审核时使用编辑后的表单值
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

重新打开返回的线程以继续处理或恢复方案。显示完整预览并等待明确的决定。

## 编辑方案并刷新界面

要放弃现有方案并审核修改，请先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时获取编辑后的参数。

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // 显示新预览并等待新的决定。
  }
}
```

## 将操作通知与聊天内容分开

用 `finishReason` 判断本轮对话的状态，用 `actionStatus` 判断写入状态。如果刷新记录失败，请仅重试读取。

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## 延伸阅读

[存储与提交保证](../concepts/approval.md#what-the-host-guarantees) · [恢复](../concepts/recovery.md)

[计价](../../test/booking.ts) · [SQLite 存储](../../test/worker.mjs) · [表单审批](../../test/direct.mjs) · [应用流程](../../test/app-journeys.mjs)
