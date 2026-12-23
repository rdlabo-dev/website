---
title: "工具 · TypeScript"
sourceRevision: 4db8e282918199c2c4a378eec2d61e690b34b36d3256ada46b07eb5ba02a0738
---

读取工具是可以直接调用的函数。要让其他调用方使用它，请将同一个函数传给[智能体](agent.md)或 [MCP 服务器](mcp.md)。

```sh
npm install @agent-inside/core zod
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

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview: false`。

| 选项 | 用途 |
| --- | --- |
| `id` | 为每个变更操作指定稳定的 ID，例如 `booking.update`。读取操作可省略此项。 |
| `preview` | 向做决定的人展示变更内容。 |

如需估价，请注册返回价格的读取工具。每个智能体或 MCP 服务器都会拒绝重复 ID，包括读取工具的 ID。参阅[变更操作定义](approval.md#define-an-action)和 [TypeScript 参考](../reference/@agent-inside.core.md#tool)。

## 请求审批

可以[不用模型提交表单](approval.md#request-approval-from-a-form)，也可以[使用聊天](approval.md#request-approval-from-chat)。两者共用同一套[确认和恢复流程](approval.md#confirm-or-decline)。

预览必须返回非空白的 `summary`、非空白的私有 `revision` 和非空的 `changes` 对象。可选的 `warnings` 是字符串数组。序列化后的预览不得超过 16 KiB。

提交 JSON 参数。模式转换可以返回有效的 `Date` 或普通 JSON 值。SDK 保存原始输入，并在审批时重新验证。请确保转换具有确定性，将所有重要条款与修订版本绑定。

直接调用的读取和变更操作接受 `{ context, logger, signal }`。如果调用者提供了信号，读取和预览就会收到该信号。一旦获批的写入开始，即使调用者断开连接，SDK 也会完成结果记录。

### 版本冲突

如果修订版本已变且没有写入任何内容，请返回 `{"status":"version_conflict"}`。调用者会收到 `{"status":"not_executed"}`。请获取新的预览并再次请求确认。

立即调用不提供获批的修订版本或操作 ID。如需通过持久化存储恢复操作，请使用[线程审批](approval.md)。
