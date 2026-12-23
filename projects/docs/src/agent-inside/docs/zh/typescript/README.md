---
title: "TypeScript · 快速入门"
sourceRevision: 8766da47b79e2deb65986acfd7d67f1518c33e31e390700dd95ee0b4f965882e
---

定义一次工具，就能直接调用、从聊天智能体调用，或通过 MCP 服务器调用。三种方式使用相同的权限检查和审批规则。

## 1. 创建工具

`tool()` 将应用操作转换为可调用的函数。SDK 根据 `inputSchema` 检查参数，调用 `execute`，再根据 `outputSchema` 检查结果。

示例中，餐厅每位客人收费 `$50`。我们将内存中的两人预订改为四人，无需模型或 API 密钥。

```sh
npm install @agent-inside/core zod
```

<!-- quickstart ts -->

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const booking = { guests: 2 }
const total = (guests: number) => guests * 50

const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.string(),
  execute({ guests }) {
    booking.guests = guests
    return '$' + total(guests)
  },
})

const result = await updateBooking({ guests: 4 })
console.log(result) // $200
```

调用 `updateBooking` 会立即更新预订并返回 `$200`。接下来的两步将添加权限检查，并让客人有机会核对价格。

## 2. 用 `enabled` 控制访问

用 `enabled` 控制谁可以运行工具。调用工具时，应用可通过 `context` 传入登录用户的 ID 或权限。SDK 会使用该上下文调用 `enabled`。

```diff
  const updateBooking = tool({
    id: 'booking.update',
+   enabled: (guest: { canChange: boolean }) => guest.canChange,
    description: 'Change the number of guests on my booking',
```

返回 `true` 允许调用，返回 `false` 拒绝调用。此处应用已检查客人的权限并将结果保存在 `context.canChange` 中。

```diff
- const result = await updateBooking({ guests: 4 })
+ const result = await updateBooking({ guests: 4 }, { context })
```

如果 `canChange` 为 `false`，直接调用会在修改预订前引发 `Error: Access denied`。

## 3. 预览变更

即使客人有权修改预订，也可能想先核对价格。添加 `preview` 即可在更新前暂停并等待审批。

```diff
    enabled: (guest: { canChange: boolean }) => guest.canChange,
+   preview: ({ guests }) => ({
+     revision: String(booking.guests),
+     summary: 'Change my booking?',
+     changes: { guests, total: total(guests) },
+   }),
    description: 'Change the number of guests on my booking',
```

返回简短的 `summary` 和拟议的 `changes`，供客人审核。SDK 使用私有的 `revision` 检测预订变化。这里仅人数可变。以下每个示例均从最初的两人预订开始。

| | 当前 | 拟议 |
| --- | ---: | ---: |
| 人数 | 2 | 4 |
| 总价 | $100 | $200 |

处理实际预订时，请将影响方案的所有条件纳入修订版本。[保存时再次核对](approval.md#define-an-action)，每个操作 ID 最多写入一次。

## 4. 直接调用工具

表单可以将人数直接传给 `updateBooking`。启用 `preview` 后，SDK 使用[仅限该客人的 `storage`](approval.md#thread-storage) 保存方案，直到客人做出决定。

```ts
const result = await updateBooking({ guests: 4 }, { context, storage })
```

当 `result.status` 为 `pending` 时，预订仍为两人。请显示 `result.summary`、`result.changes`、可能的警告和到期时间。如果客人选择批准，请将所显示方案的 `actionId` 传回同一函数。

```ts
if (result.status === 'pending') {
  const next = await updateBooking({
    actionId: result.actionId, action: 'approve', context, storage,
  })
}
```

如果客人拒绝，请使用 `reject`。若 `next.status` 再次为 `pending`，请显示新方案，使用新的 `actionId` 等待客人重新决定。只有 `executed` 才能确认更新已完成。

## 5. 在聊天中使用工具

将 `updateBooking` 注册到 `tools` 中，让[聊天模型](agent.md)根据消息提出人数。应用仍负责提供 `context` 和 `storage`。重新打开已保存的方案时请使用相同的 `version`。

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const result = await agent.run('Change my booking to four.', { context, storage })
```

[在 Playground 中试用](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。对 `$200` 的方案选择“Approve”。演示会在 SDK 重新核对方案前将价格提高到 `$220`。

工具及参数没有变化。客人同意的价格是 `$200`，所以新价格仍需审批。客人选择“Approve $220” 前，“Writes”一直为 0。

## 6. 通过 MCP 公开工具

在 [MCP 服务器](mcp.md#approve-a-change-in-the-host)上注册同一个工具，让客户端能够请求修改预订。客户端提供人数，应用仍负责控制审批。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant', version: 'booking-v1',
  tools: { updateBooking },
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

将调用者的 `context` 传给 `server.handle`。应用中的 `storageFor` 选择该调用者的存储，`confirmBookingChange` 询问客人是批准还是拒绝。

[工具选项](tools.md) · [审批与存储](approval.md) · [运行时支持](../README.md#runtime-support)
