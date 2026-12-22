---
title: "工具 · TypeScript"
sourceRevision: 20c171f7e07336b5ad4a7c722a0c0b602db8c2e9158487223a8005044db430b1
---

读取工具是可以直接调用的函数。要让其他调用方使用它，请将同一个函数传给[智能体](agent.md)或 [MCP 服务器](mcp.md)。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

示例在 Node.js 24 上运行，使用了 Zod。你也可以[复用其他验证器](#schemas)。

## 读取

将代码保存为 `lookup.mjs`，然后运行 `node lookup.mjs`。无需模型或 API 密钥。

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

查询四人桌会返回两个时段。对于六人桌，`await tables({ guests: 6 })` 只返回 `["20:00"]`。

## tool()

`tools: { tables }` 中的键就是聊天和 MCP 中的工具名。

| 选项 | 用途 |
| --- | --- |
| `description` | 告诉模型何时使用该工具。 |
| `inputSchema` | 验证调用者提供的参数。 |
| `outputSchema` | 验证公开结果。 |
| `execute` | 使用已验证的参数调用服务。 |
| `enabled` | 针对每个调用者[控制访问权限](#context-and-permissions)。 |

## 模式

直接读取支持 [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema)，包括异步验证器。对于聊天、结构化输出和 MCP，请选择同时实现 Standard JSON Schema V1 的模式。`agent.handle` 与 `agent.run` 使用相同的工具模式。

- 模型输入采用 draft-07。工具结果和 MCP 采用 draft-2020-12。
- Zod 对象保留严格的键检查。使用其他验证器时，可按需配置为拒绝额外字段。
- 请确保转换结果具有确定性且能用模式表示。审批时会再次验证原始输入。

## 上下文与权限

| `enabled` | 直接读取 | 聊天 | MCP |
| --- | --- | --- | --- |
| 省略 | 允许 | 可用 | 注册失败 |
| `true` | 允许 | 可用 | 可用 |
| `false` | 拒绝 | 隐藏 | 隐藏 |
| 谓词函数 | 返回真值时允许 | 返回真值时可见 | 返回真值时可见 |

对于公开数据，请使用 `true`。对于私有预订，请根据已登录的客人构建 [`context`](../guides/context.md)，并在服务中重新检查访问权限。

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

## 变更操作

通过智能体或 MCP 执行变更需要审批。直接将变更操作作为函数调用时，默认会立即执行。

| 选项 | 用途 |
| --- | --- |
| `id` | 为每个变更操作指定稳定的 ID，例如 `booking.update`。读取操作可省略此项。 |
| `preview` | 向做决定的人展示变更内容。 |
| `previewInChat` | 还允许模型请求只读的估价结果。 |
| `reconcile` | 若回复丢失，按操作 ID 查询回执。 |

选择一个预览选项。使用智能体或 MCP 时，请提供 `reconcile`。每个智能体或 MCP 服务器都会拒绝重复的 ID，读取操作的 ID 也不例外。参见[变更操作定义](approval.md#define-an-action)和 [TypeScript 参考](../reference/@agent-inside.core.md#tool)。

## 在同一端点预览和保存

如果表单有自己的审批流程，请在服务器代码中设置预览模式。将已通过身份验证的预订作为上下文传入。只接受客户端提供的输入和可选的哈希值。

```ts
const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

1. 省略哈希值即可获得 `{preview, hash}`。显示摘要、变更内容和所有警告。修订版本不对外公开。
2. 确认后，提交相同的输入和哈希值。若匹配，每次调用都会执行一次，直接返回经验证的输出，无需再次生成预览。若不匹配，则返回新预览。预览响应与执行输出应采用不同的数据结构。
3. 写入前，在服务中重新检查访问权限、变更对象和当前条款。哈希值根据工具 ID 和经验证的 JSON 输入计算得出。任何人都可以计算它。它既不能证明用户已同意，也不能证明信息仍是最新的，更无法防止重放。

如果变更处理程序返回 `{"status":"version_conflict"}`，直接调用只会返回 `{"status":"not_executed"}`。请刷新记录并请用户重新做决定。成功结果的模式仅适用于已完成的写入。

在预览模式下，计算哈希值、生成预览和执行操作都使用同一份规范化的 JSON 输入。如果顺序很重要，请使用字符串键和显式数组。两次请求请使用同一个 SDK。

直接调用会检查 `enabled`，并验证输入和执行输出。SDK 不会为直接调用提供托管的修订版本或操作 ID。应用负责审批和处理重复提交。若需借助持久化记录恢复操作，请使用[线程审批](approval.md)。
