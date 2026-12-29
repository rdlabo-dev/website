---
title: "审批（TypeScript）"
sourceRevision: 12f7ba54aca4fa7197031e2bc9c63d6ceda4d50cfe86ee1843c034652a495f6e
---

用户询问“四个人多少钱？”时，智能体不应将预订改成四人。

如果用户明确要求“把预订改为四人”呢？

如果总价从 100 美元翻倍到 200 美元，用户可能想先看新价格再决定。

Agent Inside 可以在运行工具前暂停，请用户审批。

> 修改今晚的预订 B42 吗？
> - 人数 2 → 4
> - 总价 $100 → $200
>
> 批准或拒绝

用户批准提案时，Agent Inside 会重新核对价格。若价格从 200 美元涨到 220 美元，SDK 将返回新提案供用户审批。在用户同意新总价前，预订仍为两人。

本指南介绍如何为变更用餐人数请求审批，并按用户批准的条件恢复操作。

[无需 API 密钥即可试用价格变更和二次审批](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)

## 运行工具前请求审批

给工具添加 `preview` 回调，以便更新预订前请求审批。

工具将准备提案与应用获批变更分开处理。

| 步骤 | 用途 | 将两人预订改为四人 |
| --- | --- | --- |
| `preview` | 为用户准备提案 | 显示总价将从 100 美元涨到 200 美元，预订仍为两人 |
| `execute` | 应用获批变更 | 确认获批条件仍成立，再将预订改为四人 |

### 预览变更

预订 B42 为两人，每人 50 美元。应用识别预订并检查用户权限。通过 `booking` 和 `permission` 这两个字段传入两项信息，它们属于 `Context`。

```ts id=approval-booking
const booking = { id: 'B42', guests: 2, total: 100, price: 50 }

type Context = {
  booking: typeof booking
  permission: 'none' | 'readonly' | 'readwrite'
}
```

<!-- text=approval-quote -->
先定义 `quote()` 计算新总价。它返回含有三个属性的对象。

<!-- text=approval-fields -->
| 属性 | 用途 |
| --- | --- |
| `summary` | 用于确认对话框的简短提案说明 |
| `changes` | 拟议变更前后的人数和价格 |
| `revision` | 将预订 ID 与新旧人数和总价组合成字符串。ID 能区分人数和价格相同的预订 |

```ts id=approval-quote
function quote(booking: Context['booking'], guests: number) {
  const total = guests * booking.price
  return {
    revision: JSON.stringify([booking.id, booking.guests, booking.total, guests, total]),
    summary: `Change booking ${booking.id} for tonight?`,
    changes: {
      guests: { before: booking.guests, after: guests },
      total: { before: booking.total, after: total },
    },
  }
}
```

查看四人报价。

```ts id=approval-inspect-quote
console.log(quote(booking, 4))
```

```json id=approval-quote-result
{
  "revision": "[\"B42\",2,100,4,200]",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

<!-- text=approval-dialog -->
开头的对话框从 `summary` 属性获取问题，从 `changes` 获取人数和总价。

### 应用获批变更

定义 `updateBooking` 来更改人数。提供 `preview` 回调时，也要设置稳定的 `id` 来标识工具。

```ts id=approval-update-booking
import { tool, type ToolContext, VersionConflictError } from '@agent-inside/core'
import { z } from 'zod'

export const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the guest count on a booking',
  enabled: (context: Context) => context.permission === 'readwrite',
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview: ({ guests }, { context }: ToolContext<Context>) => quote(context.booking, guests),
  execute({ guests }, { context, revision, actionId }) {
    if (!revision || !actionId || context.permission !== 'readwrite') {
      throw new Error('Approval and write access required')
    }
    const { booking } = context
    const current = quote(booking, guests)
    if (revision !== current.revision) {
      throw new VersionConflictError()
    }
    booking.guests = guests
    booking.total = current.changes.total.after
    return { status: 'completed' as const, text: `Guest count updated to ${guests}. The total is $${booking.total}.` }
  },
})
```

如果餐厅无法安排四人就餐，请在 `preview` 中抛出应用错误。直接调用工具或使用 `agent.run()` 时，错误会向上传播。HTTP 和 MCP 会隐藏异常详情。首次检查失败时，SDK 不会保存提案。如果在审批时检查失败，预订保持不变，原提案仍处于待审批状态。

用户批准后，SDK 再次调用 `preview`，将 `revision` 与原提案中的值比较。检查后价格仍可能立即变化，因此 `execute` 会在保存前再次调用 `quote()`。

| 检查时机 | 条件变化时的行为 |
| --- | --- |
| 审批时在 `preview` 中检查 | SDK 返回状态为 `pending` 的新提案。请重新请求审批 |
| 保存前在 `execute` 中检查 | 应用停止更新并发出 `VersionConflictError`。SDK 向调用者返回 `not_executed` |

即使设置了 `preview: false`，也必须将余位和价格检查与写入放在同一个原子操作中。仅在确定未发生写入时才抛出 `VersionConflictError`。使用 `preview: false` 直接调用并立即执行时，异常会传给应用。如果写入可能已成功，请先核实原操作再重试。

## 测试价格变化时的行为

<!-- text=approval-test -->
用断言验证在用户批准新价格前预订不变。

### 检查写入权限

以只读用户身份直接调用 `updateBooking`。

```ts id=approval-test-permissions
import assert from 'node:assert/strict'
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const reader: Context = { booking, permission: 'readonly' }
await assert.rejects(updateBooking({ guests: 4 }, { context: reader, storage }), /Access denied/)
assert.equal(booking.guests, 2)
```

权限为 `readonly` 时，调用引发 `Error: Access denied`。不会创建提案，也不会修改预订。

### 价格变化时再次询问

现在以具有写入权限的用户身份调用 `updateBooking`，指定四人。状态 `pending` 表示工具正在等待用户决定。预订仍是两人。

```ts id=approval-propose
const context: Context = { booking, permission: 'readwrite' }
const initial = await updateBooking({ guests: 4 }, { context, storage })
assert.equal(initial.status, 'pending')
console.log(initial.changes) // 总价 $100 → $200

assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

假设用户查看 200 美元的提案时，单价从 50 美元涨至 55 美元。传入屏幕上提案的 `actionId`，模拟用户选择批准。

```ts id=approval-reprice
booking.price = 55
const revised = await updateBooking({
  actionId: initial.actionId, action: 'approve', context, storage,
})
assert.equal(revised.status, 'pending')
assert.notEqual(revised.actionId, initial.actionId)
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
console.log(revised.changes) // 总价 $100 → $220
```

状态再次变为 `pending`。新提案的 ID 不同，原预订保持不变。

### 批准或拒绝

显示新价格。如果用户批准，这次请传入 `revised.actionId`。

```ts id=approval-approve
const result = await updateBooking({
  actionId: revised.actionId, action: 'approve', context, storage,
})
assert.equal(result.status, 'executed')
assert.equal(booking.guests, 4)
assert.equal(booking.total, 220)
```

要试验拒绝提案，请用以下代码替换最后的批准步骤，从头再次运行示例。

```ts id=approval-reject
const result = await updateBooking({
  actionId: revised.actionId, action: 'reject', context, storage,
})
assert.equal(result.status, 'rejected')
assert.equal(booking.guests, 2)
assert.equal(booking.total, 100)
```

每一步都要比较提案总价和实际预订总价。最后两行显示 220 美元提案的两种可能结果。

| 用户操作 | 状态 | 预订人数 | 预订总价 | 提案总价 |
| --- | --- | ---: | ---: | ---: |
| 变更前 | — | 2 | $100 | — |
| 请求改为四人 | `pending` | 2 | $100 | $200 |
| 涨价后批准 $200 的提案 | `pending` | 2 | $100 | $220 |
| 批准 $220 的提案 | `executed` | 4 | $220 | — |
| 拒绝 $220 的提案 | `rejected` | 2 | $100 | — |

## 在应用中请求审批

刚才直接调用的 `updateBooking` 工具也可用于[现有表单](#request-approval-in-a-form)、[AI 聊天](#request-approval-in-chat)或 [MCP 服务器](#request-approval-over-mcp)。

工具已能计算新价格并核对获批条件。每个界面都需要展示提案并将用户决定传回工具。

以 [`updateBooking` 的定义](#ask-for-approval-before-running-a-tool)为起点，分别测试各示例。测试价格变化后，将预订重置为两人，每人 50 美元，共 100 美元。

### 创建确认对话框

状态为 `pending` 时，在屏幕上标明预订，并用 `summary` 和 `changes` 显示开头的对话框。显示所有 `warnings`，将 `expiresAt` 转成日期和时间，让用户知道提案何时过期。

对话框和工具使用不同的值来标识提案和检查条款。

| 字段 | 定义或获取位置 | 标识对象 |
| --- | --- | --- |
| `id` | 使用 `tool()` 的工具定义 | 工具，本例为 `booking.update` |
| `toolId` | 待审批结果 | 创建提案的工具 |
| `threadId` | 结果 | 从初始请求到完成的操作序列 |
| `actionId` | 待审批结果 | 向用户展示的具体提案 |
| `revision` | 由 `preview` 返回并传给 `execute` | 请求用户批准的预订和条款 |

即使在同一线程中，替代提案也会获得新的 `actionId`。发送给界面的待审批结果不含 `revision`。

每次读写都要检查已验证用户能否访问预订。打开对话框前，在用户会话中保存线程 ID 和所显示的提案 ID。关闭对话框而未决定时，提案仍待审批。

流程涉及多个请求时，请使用[持久化存储](storage.md#choose-a-storage-format)。每次请求都根据已验证用户的当前权限和目标预订重建 `context`。

### 在表单中请求审批

用户选择审核变更时，将表单中的人数读入 `guests` 并传给 `updateBooking`。在服务器上构建批准或拒绝的参数。切勿将模型输出或原始请求体直接转发给 `updateBooking`。

```ts id=approval-form-offer
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const guests = 4

let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) {
  throw new Error('Missing thread ID')
}
```

提交时，从用户会话中取回已保存的提案 `offer`。将表单显示的 ID 放入 `submittedActionId`，用户的决定放入布尔值 `approved`。若工具返回新的待审批提案，刷新对话框前先替换会话中的提案及其 ID。

```ts id=approval-form-decision
if (offer.status === 'pending') {
  if (submittedActionId !== offer.actionId || typeof approved !== 'boolean') {
    throw new Error('Review the current proposal')
  }
  const decision = await updateBooking({
    actionId: offer.actionId, action: approved ? 'approve' : 'reject', context, storage,
  })
  if (decision.status === 'pending') {
    offer = decision
  }
  console.log(decision.status)
}
```

### 在聊天中请求审批

在聊天智能体中注册 `updateBooking`。若工具有 `preview` 回调，`createAgent()` 就需要 `version`。

这里 `booking-v1` 标识工具契约。审批时，SDK 检查契约是否与创建提案时一致。线程版本在每次保存时递增，而 `revision` 反映报价条款。

```ts id=approval-chat-agent
import { createAgent, memoryStorage } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const storage = memoryStorage()
const context: Context = { booking, permission: 'readwrite' }
const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { updateBooking },
  version: 'booking-v1',
})
const chatResult = await agent.run('Change my booking to four guests.', { context, storage })
```

要[恢复丢失的首次答复](storage.md#recover-a-missing-first-reply)，请在发送问题前保存 UUID，并通过 `newThreadId` 传入。发送下一次请求前，先用同一 ID 恢复。通过智能体或 MCP 立即写入时，SDK 会提供 `actionId`，但不提供 `revision`。如果结果不确定，请用该 ID 查找回执。直接调用并立即执行时，需要使用应用自己的请求 ID。一个线程可以包含多次操作。

只向有权决定的用户展示提案。要回答“四个人多少钱？”等问题，请单独注册一个与 `updateBooking` 共用计价逻辑的只读工具。

状态为 `pending` 时，`decide()` 调用应用函数 `confirmBookingChange()` 打开对话框。实现此函数时，批准返回 `true`，拒绝返回 `false`，用户未做决定就关闭对话框时返回 `undefined`。

```ts id=approval-chat-decide
import type { Result } from '@agent-inside/core'

type Pending = Extract<Result, { status: 'pending' }>

async function decide(
  result: Result,
  confirmBookingChange: (offer: Pending) => Promise<boolean | undefined>,
) {
  while (result.status === 'pending') {
    const approved = await confirmBookingChange(result)
    if (typeof approved !== 'boolean') {
      break
    }
    result = await agent.run({
      actionId: result.actionId,
      action: approved ? 'approve' : 'reject',
      context,
      storage,
    })
  }
  return result
}
```

将 `agent.run()` 的结果和回调 `confirmBookingChange()` 传给 `decide()`。

```ts id=approval-chat-result
const chatDecision = await decide(chatResult, confirmBookingChange)
if (chatDecision.status === 'executed') {
  console.log('Booking updated.')
}
```

若工具再次返回 `pending`，下次循环会显示新提案。关闭对话框则退出循环，不发送决定。

本例在同一进程中等待决定。若决定通过另一个请求到达，请向 `agent.run()` 传入包含用户当前权限的新 `context`。

### 通过 MCP 请求审批

MCP 服务器每次工具调用只征求一次决定。价格变化时，各界面对新提案的处理方式不同。

| 界面 | 价格变化时的行为 |
| --- | --- |
| 表单 | 用 `updateBooking` 返回的新提案刷新对话框 |
| 聊天 | `decide()` 使用 `agent.run()` 返回的新提案重新打开对话框 |
| MCP | 客户端收到工具错误。宿主从原线程获取新提案并展示给用户 |

要在 MCP 服务器上注册 `updateBooking`，请提供两个应用函数。

- `storageFor` 返回限定为已验证用户和目标预订的存储。
- `approve` 向该用户显示提案，批准返回 `true`，拒绝返回 `false`。若用户关闭对话框，则引发异常中止决策。MCP 客户端收到工具错误，提案仍待审批。

```ts id=approval-mcp-server
import { createMcpServer } from '@agent-inside/mcp'
import type { Result, ThreadStorage } from '@agent-inside/core'

type BookingOffer = Extract<Result, { status: 'pending' }> & {
  threadId: string
  context: Context
}

const version = 'booking-v1'

function createBookingServer(
  storageFor: (context: Context) => ThreadStorage,
  approve: (offer: BookingOffer) => Promise<boolean>,
) {
  return createMcpServer({
    name: 'restaurant',
    version,
    tools: { updateBooking },
    storage: storageFor,
    approve,
  })
}
```

<!-- text=approval-server -->
将两个函数传给 `createBookingServer()`。每次请求都要检查用户权限和预订，再通过 `context` 将它们传给 `server.handle()`。

宿主必须在仅授权用户可操作的界面中获取决定。仅凭工具参数或 MCP 客户端的声明无法证明已批准。打开对话框前，为该用户和预订记录工具 ID、服务器版本、线程 ID 和提案 ID。

#### 条款变化时重新请求审批

价格变化导致工具错误时，原线程已保存新提案。宿主应调用 `updateBooking.restore()` 获取它。不要重发 `tools/call`。

向以下函数传入保存的线程 ID、重新核实用户和预订后的最新 `context`、存储选择器 `storageFor` 和回调 `confirmOffer`。让 `confirmOffer` 显示最新提案，批准返回 `true`，拒绝返回 `false`，关闭对话框返回 `undefined`。恢复和决策都使用原服务器的 `version`。

```ts id=approval-mcp-review
async function reviewBooking(
  threadId: string,
  context: Context,
  storageFor: (context: Context) => ThreadStorage,
  confirmOffer: (offer: BookingOffer) => Promise<boolean | undefined>,
) {
  const access = { context, storage: storageFor(context), version }
  const result = await updateBooking.restore(threadId, access)
  if (result?.status !== 'pending') {
    return result
  }

  const approved = await confirmOffer({ ...result, threadId, context })
  if (typeof approved !== 'boolean') {
    return result
  }
  return updateBooking({
    ...access,
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
  })
}
```

让 `confirmOffer` 在显示新提案前记录其 ID。用户关闭对话框时退出，不发送决定。若提交决定后再次收到 `pending` 响应，请用户审核最新条款。若无法确认结果，请[核实原操作](#recover-when-no-response-arrives-after-approval)。

## 管理待审批提案

回到[表单示例](#request-approval-in-a-form)，从应用刚显示四人提案的地方继续。

### 允许用户编辑提案

假设用户决定改为三人。将新人数读入 `editedGuests`，拒绝四人提案，再创建三人提案。

```ts id=approval-edit
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') {
    throw new Error('Restore the original thread')
  }
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) {
    throw new Error('Missing thread ID')
  }
}
```

新提案就绪后，替换会话中的线程 ID 和提案 ID，显示三人总价。若不确定原拒绝是否成功，发送其他请求前先检查原线程。

### 恢复待审批提案

若用户在决定前刷新页面，将会话中的线程 ID 传给 `updateBooking.restore()`。确认用户仍有权修改预订，并使用该预订对应的存储。

```ts id=approval-restore
const pendingOffer = await updateBooking.restore(threadId, { context, storage })
if (pendingOffer?.status === 'pending') {
  console.log(pendingOffer.summary, pendingOffer.changes)
}
```

若状态为 `pending`，使用恢复的提案 ID 重新打开对话框。

### 设置审批时限

若报价仅在五分钟内有效，请设置 `approvalTimeoutMs`，设置时机为[创建提案](#request-approval-in-a-form)时。

```diff id=approval-timeout
- let offer = await updateBooking({ guests }, { context, storage })
+ let offer = await updateBooking({ guests }, { context, storage, approvalTimeoutMs: 5 * 60 * 1000 })
```

默认审批时限为 15 分钟。

## 在预订服务中保存变更

到目前为止，工具直接在 `booking` 中更新人数和总价。在实际服务中，用户审核提案时，其他客人可能订走最后一桌，员工也可能调整价格。

### 检查权限和条款

即使用户批准了 220 美元的四人预订，保存时也可能只剩两个座位。更新数据库前，再次核实 `preview` 提供的余位和价格。

将所有可能影响审批的条件纳入 `revision`，该值由 `quote()` 返回。除预订 ID、人数和价格外，还可能包括余位和费用。在 `execute` 中锁定预订、余位和计价行，在同一事务中检查写入权限和当前条件。

若已无法安排四人，保留原预订并发出 `VersionConflictError`。应用收到 `not_executed`，告知用户预订未变。

对于“只有全额退款才取消”等附条件请求，准备提案和保存前都要核实条件成立。

### 防止重复写入

即使用户点击两次批准，同一提案最多只能更新一次预订。SDK [检查线程版本](storage.md#prevent-conflicting-updates)，确保只有一个请求能运行 `execute`。

预订服务也必须保证每个提案最多更新一次。例如，在 PostgreSQL 中，对 `scope_id`（授权范围）与 `action_id`（提案 ID）两列添加联合唯一约束。更新预订的事务开始时就插入这对值。

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

首次插入返回提案 ID，可继续更新。若该组合已存在，插入不返回任何行。检查原操作结果后结束，不再更新预订。

### 保存回执

预订服务会记录哪个提案导致了变更、涉及哪笔预订和具体改动。这份结果记录就是回执。

<!-- text=approval-receipt -->
在 `execute` 返回的对象中，将 `text` 设为确认消息，将 `status` 设为 `completed`。在输出模式中包含这两个属性。请勿在确认消息中包含私密信息。

对于在线程中跟踪的变更，`text` 经 UTF-8 编码后不得超过 4,096 字节（4 KiB）。如果内容为空白或超过此上限，SDK 会将答复和已保存线程中的整条确认消息替换为“Action completed.”。已完成的写入不受影响。

本例中，在刚插入的行中记录人数从两人改为四人、最终总价 220 美元。预订更新和回执一起提交。如果失败，事务可回滚两次写入，包括提案 ID。

| 存储位置 | 内容 |
| --- | --- |
| 通过 `ThreadStorage` 使用的 SDK 存储 | 对话历史、待审批提案、智能体执行状态和结果 |
| 预订服务数据库 | 确认的人数和价格，以及每个提案 ID 的回执 |

SDK [保存线程](storage.md#save-even-when-there-are-no-new-messages)的事务与预订服务保存预订和回执的事务是分开的。

## 审批后未收到答复时恢复操作

假设用户点击批准后连接立即中断。即使没有显示确认信息，预订也可能已变更。

在表单中，用打开对话框前保存的线程 ID 核实原操作。重发任何变更前都要先检查。

```ts id=approval-recover
const saved = await updateBooking.restore(threadId, { context, storage })
console.log(saved?.status)
```

聊天时使用 [`agent.restore()`](agent.md#retrieve-a-conversation)。使用 MCP 时，请[包含原服务器版本](#request-approval-again-when-the-terms-change)，传给 `updateBooking.restore()`。

| 恢复后的状态 | 含义 |
| --- | --- |
| `pending` | 最新提案正在等待用户决定 |
| `executed` | 已确认预订变更 |
| `rejected` | 用户拒绝了提案 |
| `not_executed` | 已确认预订未变 |
| `outcome_unknown` | 不确定预订是否变更 |

<!-- text=approval-expiry -->
提案过期后，`updateBooking.restore()` 可能返回 `null`。若结果不明，请[核实原操作](#check-an-operation-with-an-unknown-outcome)。

### 显示已确认的变更

核对恢复的提案 ID 是否与提交的一致。显示预订服务回执中确认的人数和价格。若无法读取最新预订详情，只重试读取。

### 检查结果未知的操作

如果服务器在预订服务提交变更后立即停止，SDK 可能未能保存结果。线程只记录执行已开始，恢复时返回 `outcome_unknown`。

将恢复的 `actionId` 与打开对话框前保存的提案 ID 比对。用该 ID 在预订服务中查找回执。尚未找到回执可能意味着操作仍在进行。请等到[核实原操作结果](../reference/errors.md#when-the-outcome-is-unknown)后再重新发送变更。

## 小结

<!-- text=approval-summary -->
将 `preview` 和 `execute` 定义在 `updateBooking` 上，表单、AI 聊天和 MCP 即可共用计价逻辑并核对相同的获批条件。

[存储](storage.md)保留提案和执行状态。即使关闭应用，用户也能在提案过期前返回，查看最新条款并做出决定。

在预订服务中，保存前应再次检查获批条款，每个提案 ID 只允许更新一次。如果答复丢失，请先用该 ID 查找回执，再决定下一步。

- [预览字段与审批参数](../reference/typescript-approval.md)
