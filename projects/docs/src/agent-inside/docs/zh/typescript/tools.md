---
title: "工具（TypeScript）"
sourceRevision: d1541c4dfd61cc8d988aac79928b239065b7cdd8ac29dc40ef607b7e13d381ea
---

工具是带有说明和输入输出模式的应用函数。以查询余位的 `tables` 为例。

```ts id=tools-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

<!-- text=tools-overview -->
本指南介绍传给 `tool()` 的属性，以及如何扩展和测试生成的工具。

## 工具的组成

<!-- text=tools-schema -->
TypeScript 推断 `tables` 的参数与返回类型，依据是传给 `tool()` 的模式。这里 `guests` 的类型为 `number`，函数返回 `Promise<string[]>`。

<!-- text=tools-definition -->
| 属性 | 用途 | `tables` 示例 |
| --- | --- | --- |
| `description` | 告诉聊天模型和 MCP 客户端工具的用途 | “查询今晚的余位” |
| `enabled` | 用布尔值或函数设置可用性 | `true` 允许任何人查询余位 |
| `inputSchema` | 执行前验证参数 | 要求 `guests` 为正整数 |
| `outputSchema` | 验证返回值 | 应返回时间字符串数组。没有空桌时，空数组 `[]` 有效 |
| `execute` | 使用已验证的参数执行操作 | 四人返回 `19:00` 和 `20:00`，六人只返回 `20:00` |

## 扩展工具

### 1. 复用现有函数

假设预订应用已在搜索界面使用 `findTables`。若在工具中重复实现规则，每次营业时间或人数上限变化时都要修改两处。

```ts id=tools-find-tables
function findTables(guests: number) {
  if (guests > 6) {
    return []
  }
  return guests <= 4 ? ['19:00', '20:00'] : ['20:00']
}
```

将 `tables` 的余位查询逻辑替换为对 `findTables` 的调用。

```diff id=tools-reuse-function
- execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
+ execute: ({ guests }) => findTables(guests),
```

### 2. 通过 `context` 传入应用数据

“今晚有四人桌吗？”说明了人数。应用决定用户是否有权查询余位。将人数传给 `tables`，另通过 `context` 传入已验证的用户信息。

定义 `Context` 类型表示登录用户的 ID 和权限。为 `context` 显式添加注解，让类型检查器能发现用户 ID 缺失或权限拼写错误。

```ts id=tools-context
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = {
  userId: 'U1',
  permission: 'readonly',
}
```

### 3. 用 `enabled` 控制访问

当 `enabled` 设为 `true` 时，即使权限为 `none` 的用户也可以查询余位。请提供一个检查每个用户读取权限的函数。

SDK 将应用的 `context` 传给你作为 `enabled` 提供的函数。

```diff id=tools-restrict-access
  const tables = tool({
    description: 'Check table availability tonight',
-   enabled: true,
+   enabled: (context: Context) =>
+     context.permission === 'readonly' || context.permission === 'readwrite',
    inputSchema: z.object({ guests: z.int().positive() }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => findTables(guests),
  })
```

U1 具有 `readonly` 权限，因此检查返回 `true`。工具调用 `findTables` 并返回四人可用时段。

```ts id=tools-call-with-context
const times = await tables({ guests: 4 }, { context, storage })
console.log(times) // ['19:00', '20:00']
```

权限为 `none` 时，检查返回 `false`。直接调用 `tables` 会引发 `Error: Access denied`，此时 `findTables` 尚未运行。空结果 `[]` 表示查询成功但没有空桌。

## 仅返回公开字段

假设应用需要供应商 ID，而查葡萄酒价格的人只需要酒名和价格。请在应用中保留完整记录，在读取操作内部选出允许公开的字段，再将结果传给聊天或 MCP。验证器可能会接受并保留额外字段。

```ts id=tools-public-fields
function findWine(id: number) {
  return { id, name: 'Riesling', price: 3200, supplierId: 'internal' }
}

const wine = tool({
  description: 'Look up a wine and its public price in JPY',
  enabled: true,
  inputSchema: z.object({ id: z.int() }),
  outputSchema: z.object({ name: z.string(), price: z.int() }),
  execute: ({ id }) => {
    const { name, price } = findWine(id)
    return { name, price }
  },
})

console.log(await wine({ id: 1 })) // { name: 'Riesling', price: 3200 }
```

直接调用工具也只会返回这些字段。需要完整记录时，请在应用中有权限的部分调用原函数。公开架构和描述中不要包含私有名称、示例或默认值。即使自定义了显示文本，MCP 客户端仍能读取结构化结果。

## 测试工具

### 1. 不用模型进行测试

直接调用 `tables` 测试各种人数，无需模型或 API 密钥。

```ts id=tools-test-availability
import assert from 'node:assert/strict'

assert.deepEqual(await tables({ guests: 4 }, { context, storage }), ['19:00', '20:00'])
assert.deepEqual(await tables({ guests: 6 }, { context, storage }), ['20:00'])
assert.deepEqual(await tables({ guests: 7 }, { context, storage }), [])
await assert.rejects(tables({ guests: 0 }, { context, storage }))
```

七人查询得到空结果，因为没有足够大的桌子。人数为零无效，测试预期会引发异常。

### 2. 测试访问控制

上个测试使用 `readonly` 权限。请分别用完整权限（`readwrite`）和无权限（`none`）测试同一个四人请求。

```ts id=tools-test-permissions
const editor: Context = { ...context, permission: 'readwrite' }
const denied: Context = { ...context, permission: 'none' }

assert.deepEqual(await tables({ guests: 4 }, { context: editor, storage }), ['19:00', '20:00'])
await assert.rejects(tables({ guests: 4 }, { context: denied, storage }), {
  name: 'Error',
  message: 'Access denied',
})
```

## 使用多个工具

除余位外，还允许用户查询自己的预订。预订查询工具 `getBooking` 使用的 `Context` 类型与 `tables` 相同。

<!-- text=tools-ownership -->
在 `enabled` 中检查读取权限，在 `execute` 中核实预订归属。将第二个参数类型设为 `ToolContext<Context>`，以访问应用通过 `context.userId` 提供的用户 ID。

```ts id=tools-get-booking
import type { ToolContext } from '@agent-inside/core'

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

在 `tools` 中组合这两个函数。聊天和 MCP 以 `tables` 和 `getBooking` 的名称公开它们。

```ts id=tools-collect-tools
const tools = { tables, getBooking }
```

<!-- text=tools-register -->
将 `tools` 传给 `createAgent()` 或 `createMcpServer()` 来注册两个工具。

```ts id=tools-register-tools
const agent = createAgent({ model: openai('gpt-4.1'), tools })
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

两个工具共用同一个 `Context` 类型，每次请求只需提供一次已验证用户信息。

<!-- text=tools-context -->
- 聊天时，将 `{ context, storage }` 作为第二个参数传给 `agent.run()`。
- 使用 MCP 时，将 `{ context }` 作为第二个参数传给 `server.handle()`。

具有 `readonly` 权限时，U1 能看到 `tables` 和 `getBooking`，它们出现在 MCP 的 `tools/list` 响应中。权限为 `none` 时，列表中没有这两个工具，聊天模型也收不到它们。

要验证从聊天到审批的完整流程，请[离线测试智能体](../testing.md)。

## 小结

你复用了 `findTables`，添加了输入输出验证，并检查了各用户的权限。三项行为都已在没有模型或 API 密钥的情况下完成测试。

每个新增工具都能定义自己的行为和访问规则。直接调用、聊天和 MCP 共用同一套实现和测试。
