---
title: "MCP 服务器 · TypeScript"
sourceRevision: 43de725defdd666c35e16c0de35dc60d07917e53bfe6f035d147f1fc1fe923f7
---

在本地启动一台提供公开查询的服务器。MCP 客户端自行运行循环，因此无需模型或 API 密钥。

```sh
npm install @agent-inside/core@0.3.0 @agent-inside/mcp@0.3.0 zod@^4.5.4 @hono/node-server@2
```

## createMcpServer

将代码保存为 `server.mjs`（Node.js 24）。MCP 要求显式设置 `enabled`。

```js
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
node server.mjs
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

对于私有工具，请将 `{ context }` 作为第二个参数传入，并为每个授权范围使用一个 SDK 服务器。注册时会选出可见工具，每次调用都会重新检查访问权限。授权范围变化后，请重新构建服务器。工具名称应与宿主的原生工具不同。

## 在宿主中审批变更

MCP 与恢复流程应使用相同的[预订工具](approval.md#define-an-action)、存储和版本。确认界面应先记录线程 ID，再等待已通过身份验证的用户做决定。

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  // 顶层仍可访问预览字段和 expiresAt。
  async approve({ threadId, actionId, context, interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

### 恢复丢失的回复

断开连接后，请勿重复调用 `tools/call`。使用相同的配置和所有者的最新上下文重新打开已保存的线程。

```ts
import { createAgent } from '@agent-inside/core'

const actions = createAgent({ tools, storage, version })
const result = await actions.thread({ id: threadId }).restore({ context })
```

如果方案仍待确认，请再次显示。如果结果不确定，请[核实原操作](../guides/recovery.md#restore-the-operation)。

[TypeScript 参考](../reference/@agent-inside.mcp.md#createmcpserver) · [注册测试](../../test/mcp-read.mjs)
