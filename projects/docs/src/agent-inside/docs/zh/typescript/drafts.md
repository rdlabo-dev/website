---
title: "审批与恢复"
sourceRevision: 05e2392f17f7b72cf8fa829b55e33e4a36b7839ceb623603c55693b2f980dd5c
---

[可编辑的表单](#draft-a-change-in-an-existing-form)和[聊天请求](#from-a-question-to-a-confirmed-change)都需要[限定作用域的存储和记录回执的服务](../concepts/approval.md#what-the-host-guarantees)。以下示例节选自异步处理程序。应用负责提供表单、经过身份验证的上下文和存储。

## 在现有表单中起草变更

负责起草的智能体在无法访问工具的情况下填充可编辑的表单。另一个不使用模型的智能体将客人编辑后的值提交审批。只有在验证不会改变这些值时，才能复用操作的输入模式。否则，请使用不做转换的表单模式，仅在提出变更时执行一次转换。

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// 选择“审核”时，使用编辑后的表单值
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

重新打开返回的线程即可继续处理或恢复方案。请显示完整预览，等待明确的决定。

用 `npm test` [运行表单示例](../../test/direct.mjs)。它会恢复编辑后的方案，并验证审批后变更恰好写入一次。

## 编辑方案并刷新界面

要放弃现有方案并审核修改，请先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时捕获编辑后的参数。

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // 显示新的预览并等待单独的决定。
  }
}
```

## 从提问到确认变更

如果预览仅用于确认，请使用 `preview`。若允许模型查看只读的估价结果，请选择 `previewInChat`。两者都会返回私有的 `revision`，供服务在提交时核对。

显示报价，将客人的实际回复作为 `guestMessage` 传入。将线程 ID 保存在获授权的会话中，并在重新打开时重新构建 `context`。应用负责提供 `model`、`storage` 和确认界面。

存储需实现 `withLock`、`load` 和 `save`。每次保存都必须在返回前提交。

[预订工具](../../test/booking.ts) · [SQLite 宿主](../../test/worker.mjs)

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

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

如果回复丢失，请先[恢复原线程](../concepts/recovery.md)，再重试。如果条款已变更，请显示新方案，等待新的决定。始终使用与方案一起显示的操作 ID。

## 将操作通知与聊天内容分开

用 `finishReason` 判断本轮对话的状态，用 `actionStatus` 判断写入状态。显示成功信息之前，请先[核实结果](../concepts/recovery.md)。如果刷新记录失败，仅重试读取。

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await bookingTools.booking({}, { context })
  renderBooking(current)
}
```

使用模拟记录的完整示例请参见[应用流程](../../test/app-journeys.mjs)。
