---
title: "MCP 服务器与客户端（TypeScript）"
sourceRevision: 9cd5444b3a44bd7cee95aa9d42ea764722ee65f1816d55f3f025e1aaffb5018c
---

## 启动本地服务器

在本地 MCP 服务器上公开 `tables` 函数（见[快速入门](../typescript/README.md#3-expose-the-tool-over-mcp)），从客户端直接调用。无需模型或 API 密钥。

如果已在快速入门中创建 `server`，请跳到[接收本地请求](#accept-local-requests)。若从新文件开始，请使用以下包和代码。

```sh
npm install @agent-inside/core @agent-inside/mcp zod
```

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

### 接收本地请求

安装 `@hono/node-server` 以在 Node.js 中接收 HTTP 请求。

```sh
npm install @hono/node-server
```

```ts
import { serve } from '@hono/node-server'

serve({ hostname: '127.0.0.1', port: 8000, fetch: request => server.handle(request) })
```

将文件保存为 `server.ts`。使用能直接运行 TypeScript 的 Node.js 版本，执行 `node server.ts`。服务器监听本地端口 8000。

## 调用工具

使用支持 Streamable HTTP 的 MCP 客户端连接 `http://127.0.0.1:8000/mcp`。检查 `tools/list` 是否包含 `tables`，然后用 `tools/call` 尝试以下输入。

| 参数 | 可用时段 |
| --- | --- |
| `{"guests": 4}` | `["19:00", "20:00"]` |
| `{"guests": 6}` | `["20:00"]` |
| `{"guests": 7}` | `[]` |

表中显示可用时段数组。如果客户端显示类似 `{ "result": [...] }` 的响应，请查看 `result` 字段。

对于私有数据，请在每次请求时[检查访问权限](../typescript/tools.md#3-control-access-with-enabled)。

## 向现有服务器添加工具

已有 MCP 服务器运行时，请在打开连接前调用 `server.register()`，传入已有的 `McpServer` 实例（此处名为 `existingMcpServer`）。宿主负责身份验证、速率限制、来源检查、资源和提示词。

```ts
server.register(existingMcpServer)
```

为每个授权范围分别注册工具。注册决定哪些工具可见，每次调用都会重新检查权限。授权范围变化后请重新注册。名称不要与宿主内置工具冲突。变更操作的存储工厂接收相同的可信上下文。

## 验证请求身份

在私有服务器上，[配置 OAuth 验证调用者](../typescript/authorization.md#protect-the-mcp-server-with-oauth)，并让预订服务检查预订归属。

## 在宿主中审批变更

对于[需要审批的工具](../typescript/approval.md#request-approval-over-mcp)，宿主会在打开确认界面前为用户和预订记录以下值。

| 要记录的值 | 未收到答复时的用途 |
| --- | --- |
| `toolId` 和服务器的 `version` | 使用原工具契约恢复操作 |
| `threadId` | 从限定为用户和预订的存储中取回原操作 |
| `actionId` | 核对执行结果与用户看到的提案是否匹配 |

### 恢复丢失的答复

重发 `tools/call` 可能为同一预订生成另一份提案。重新验证用户身份和预订访问权限，然后使用记录的线程 ID 恢复原操作。

- 若待审批，请[打开最新提案并征求决定](../typescript/approval.md#request-approval-again-when-the-terms-change)。
- 若操作已执行，请核对提案 ID 并显示匹配的回执。
- 若结果未知或 ID 不同，请暂缓重试，用原提案 ID 查询预订服务。

[MCP 服务器属性与访问规则](../reference/typescript-mcp.md)
