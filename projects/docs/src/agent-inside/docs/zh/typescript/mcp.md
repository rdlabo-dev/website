---
title: "MCP 服务器 · TypeScript"
sourceRevision: 5ec25a7eb88813edd5d00c3db0ed2ff90c6844216eb37503e9bfb2fa37d776cc
---

向 MCP 客户端公开[已启用的工具](README.md#context-and-permissions)。客户端自行运行循环。服务器无需模型。

`npm install @agent-inside/mcp@0.3.0`

## createMcpServer

对于应用中的公开工具 `tables`，请将 `server.handle` 挂载为 Fetch 处理程序。

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

请[验证请求身份](../guides/authorization.md)，并通过 `server.handle(request, { context })` 为私有工具提供最新的上下文。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

在 `createMcpServer` 返回的适配器上调用 `server.register(existingMcpServer, { context })`。每个授权范围使用一个 SDK 服务器。注册时选定可见的工具，使用时会再次检查权限。作用域发生变化时请重新构建服务器。若与原生工具一起使用，请确保名称不重复。

参见[注册测试](../../test/mcp-read.mjs)。

## 在宿主中审批变更

向用户征求意见前先记录线程 ID。与负责恢复变更的智能体共用[预订工具](drafts.md#from-a-question-to-a-confirmed-change)、存储和版本。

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

断开连接后，请勿再次调用工具。要恢复操作，请以同一位获授权所有者的身份调用 `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })`。

[宿主审批与恢复](../concepts/approval.md#mcp) · [TypeScript 参考](../api/@agent-inside.mcp.md#createmcpserver)
