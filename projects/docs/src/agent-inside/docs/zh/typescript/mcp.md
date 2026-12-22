---
title: "MCP 服务器 · TypeScript"
sourceRevision: b3bdce93d60e4f4d3948469318507466cef02033f326d8d561681f699a8636d3
---

MCP 客户端可以直接发现并调用 [`tables` 工具](README.md#read)，无需经过聊天智能体。客户端自行运行循环。服务器无需模型。

```sh
npm install @agent-inside/mcp@0.3.0
```

## createMcpServer

传入要公开的工具。公开查询工具 `tables` 设置了 `enabled: true`。省略 `enabled` 会导致注册失败。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

### async server.handle()

在现有的 Hono 应用中，将公开查询路由到 Fetch 处理程序。

```ts
app.all('/mcp', c => server.handle(c.req.raw))
```

对于私有工具，请通过 `server.handle(c.req.raw, { context })` 传入已通过身份验证的调用者的权限。关于调用者身份验证，请参见 [MCP 授权](../guides/authorization.md)。

### 客户端看到的内容

客户端列出工具时，会看到 `tables`，它接受一个整数参数 `guests`。在示例查询中，传入 `{"guests": 6}` 只会返回一个时段，即 `20:00`。协商使用 MCP 2026-07-28 的客户端会收到结构化内容 `["20:00"]`。旧版客户端会收到 `{"result":["20:00"]}`。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

```ts
server.register(existingMcpServer, { context })
```

每个授权范围使用一个 SDK 服务器。注册时会选出可见工具，每次调用都会重新检查访问权限。授权范围变化后，请重新构建服务器。工具名称应与宿主的原生工具不同。

## 在宿主中审批变更

MCP 与恢复流程应使用相同的[预订工具](drafts.md#define-an-action)、存储和版本。确认界面应先记录线程 ID，再等待已通过身份验证的用户做决定。

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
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

如果方案仍待确认，请再次显示。如果结果不确定，请[核实原操作](../concepts/recovery.md#restore-the-operation)。

[TypeScript 参考](../api/@agent-inside.mcp.md#createmcpserver) · [注册测试](../../test/mcp-read.mjs)
