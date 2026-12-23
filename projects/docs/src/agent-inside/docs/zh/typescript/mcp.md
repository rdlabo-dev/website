---
title: "MCP 服务器 · TypeScript"
sourceRevision: eed14e2f1d502af1f2f4a54ac0a26e534f5b72d57c4b698dd694aaa7bbd2f61f
---

在本地启动一台提供公开查询的服务器。MCP 客户端自行运行循环，因此无需模型或 API 密钥。

```sh
npm install @agent-inside/core @agent-inside/mcp zod @hono/node-server
```

## createMcpServer

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string | 是 | — | 服务器名称。 |
| `version` | string | 是 | — | 服务器版本。 |
| `tools` | 按名称索引的工具映射 | 是 | — | 为每个工具设置 `enabled`。 |
| `logger` | [日志记录器](../guides/context.md#observing-calls) | 否 | 无 | 记录调用和轮次。 |
| `storage` | 函数 | 变更操作 | 无 | 将当前上下文映射到[线程存储](approval.md#thread-storage)。 |
| `preview` | Boolean | 否 | `true` | 宿主的审批策略。 |
| `approve` | 函数 | 带预览的变更操作 | 无 | 接收包含 `threadId` 和 `context` 的待审批方案。返回解析为布尔值的 Promise。立即写入时省略。 |

工具需要时请提供 `context`。

| 方法 | 必需参数 | 返回值 |
| --- | --- | --- |
| `handle(request, { context })` | Fetch 的 `request` | `Promise<Response>` |
| `register(server, { context })` | 现有的 MCP `server` | 已注册的 `McpServer` |

将示例保存为 `server.mts`。MCP 要求显式设置 `enabled`。

```ts
import { tool } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'
import { serve } from '@hono/node-server'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
serve({
  hostname: '127.0.0.1', port: 8000,
  fetch: request => new URL(request.url).pathname === '/mcp'
    ? server.handle(request) : new Response(null, { status: 404 }),
})
```

```sh
node server.mts
```

### 客户端看到的内容

在另一个终端中调用 `tables` 查询六人桌。预期只会返回 `20:00`。

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

在 Streamable HTTP 客户端中连接到 `http://127.0.0.1:8000/mcp`，然后列出工具。对于这次调用，MCP 2026-07-28 会返回结构化内容 `["20:00"]`。旧版客户端和上面的请求会收到 `{"result":["20:00"]}`。

### async server.handle()

在现有的 Hono 应用中，将 `serve(...)` 替换为 `app.all('/mcp', c => server.handle(c.req.raw))`。

## 在不同调用方之间共用权限检查

在 TypeScript 应用中复用上面的 `tool`、`z` 和 `createMcpServer`。聊天调用使用你已配置的模型，可能产生费用。示例中的客人可以查看 19:00 的预订。在应用中，请根据[已通过身份验证的请求](../guides/authorization.md)确定客人身份，并在服务中再次检查访问权限。

```ts
import { createAgent } from '@agent-inside/core'

type Guest = { canView: boolean; time: string }
const booking = tool({
  enabled: (guest: Guest) => guest.canView,
  description: 'Read my booking time',
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

const tools = { booking }
const guest = { canView: true, time: '19:00' }
const time = await booking({}, { context: guest })

const agent = createAgent({ model, tools })
const reply = await agent.run('When is my booking?', { context: guest })

const privateServer = createMcpServer({ name: 'venue', version: '1', tools })
function handle(request: Request, guest: Guest) {
  return privateServer.handle(request, { context: guest })
}
```

每次收到 MCP 请求时，都要将当前客人传给 `handle`。

如果访问被拒绝，直接调用会失败，聊天和 MCP 中也看不到该工具。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

```ts
server.register(existingMcpServer)
```

对于私有工具，将 `{ context }` 作为第二个参数传入，并为每个授权范围单独注册。注册时选择可见工具，每次调用都会重新检查访问权限。范围变化后请重新注册。请使用与宿主原生工具不同的名称。对于变更操作，存储工厂接收相同的可信上下文。

## 在宿主中审批变更

从自己的项目中导入[已定义的变更操作](approval.md#define-an-action)和适配器。存储工厂将每个请求限定为已通过身份验证的客人及其预订。确认界面在询问客人前记录工具 ID、版本、线程 ID 和显示的操作 ID。只有在客人明确做出决定后才返回布尔值。

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { updateBooking } from './booking'
import { storageFor } from './database'
import { confirmBookingChange } from './mcp-ui'

const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools: { updateBooking }, version,
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

每次请求时，将客人的预订服务作为 `context` 传给 `server.handle`。

如果服务器公开的所有变更都可以立即执行，请在注册时设置 `preview: false` 并省略 `approve`。保留限定范围的存储工厂以跟踪写入。客户端无法通过工具参数设置此选项。

如果审批期间条款发生变化，MCP 会要求用户在应用中审核新条款。
原决定不能授权新方案。SDK 每个请求只调用一次审批回调。
按下例重新打开已保存的线程，显示最新方案，并[重新征求决定](approval.md)。
请使用新方案的操作 ID。不要重复调用 `tools/call`。

### 恢复丢失的回复

使用[上文导入的](#approve-a-change-in-the-host)变更操作和存储工厂。将 MCP 服务器的存储范围限定为已通过身份验证的所有者和对应资源。恢复时使用相同范围。断开连接后，不要重复调用 `tools/call`。请使用相同配置和所有者的最新上下文重新打开已保存的线程。

```ts
const access = { context, storage: storageFor(context), version }
const result = await updateBooking.restore(threadId, access)
```

若方案仍待审批，请再次显示。得到明确批准后，使用 `await updateBooking({ actionId: result.actionId, action: 'approve', ...access })`。如果结果不确定，请[核实原操作](../guides/recovery.md#restore-the-operation)。

[TypeScript 参考](../reference/@agent-inside.mcp.md#createmcpserver) · [注册测试](../../test/mcp-read.mjs)
