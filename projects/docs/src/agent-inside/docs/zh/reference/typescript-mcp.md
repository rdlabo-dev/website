---
title: "MCP API 参考（TypeScript）"
sourceRevision: c1c1928c0541787f396f9cbfe5f553d55414d099678def2d694a42b836c5da94
---

## MCP 客户端的访问范围

SDK 列出工具时检查 [`enabled`](typescript-tools.md#access-control-and-visibility)，执行前再次检查。隐藏工具无法按名称调用。宿主对每个请求执行[授权](../typescript/authorization.md)。读取不会调用存储工厂。

查询返回数组时，MCP 2026-07-28 客户端直接接收数组。

### 允许立即执行

[更新预订的工具](../typescript/approval.md#ask-for-approval-before-running-a-tool)需要获批的修订版本。仅对无需修订版本即可写入的处理程序禁用审批。宿主可用托管的 `actionId` 查找回执。MCP 客户端不会收到此 ID。如果服务器公开的所有变更都能立即执行，请在注册时设置 `preview: false` 并省略 `approve`。保留限定范围的存储工厂以跟踪写入。客户端无法通过工具参数设置此选项。

## createMcpServer

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string | 是 | — | 服务器名称。 |
| `version` | string | 是 | — | 服务器版本。 |
| `title` | string | 否 | — | 服务器显示名称。 |
| `description` | string | 否 | — | 描述服务器提供的功能。 |
| `icons` | `Icon` 列表 | 否 | — | 每个图标必须有 `src`，可包含 `mimeType`、`sizes` 和 `theme`。 |
| `websiteUrl` | string | 否 | — | 服务器网站，通过 `websiteUrl` 公开。 |
| `tools` | 按名称索引的工具映射 | 是 | — | 为每个工具设置 `enabled`。 |
| `instructions` | string | 否 | — | 告知客户端如何使用服务器。 |
| `toolOptions` | 按工具名映射 | 否 | — | 自定义客户端看到的工具信息以及请求输入的方式。 |
| `configure` | 函数 | 否 | — | 在官方 `McpServer` 上注册资源、提示和补全功能。 |
| `extensions` | 列表 | 否 | — | 安装官方 SDK 的扩展。 |
| `subscriptions` | 事件总线 | 否 | — | 通过共享总线向监听的客户端发布变更。 |
| `cacheHints` | 按方法映射 | 否 | — | 为可缓存的结果设置新鲜度和共享提示。 |
| `requestStateKey` | `Uint8Array` 或字符串 | 否 | 每个服务器实例随机生成 | 在处理同一输入请求的副本间共享密钥。 |
| `streaming` | Boolean | 否 | `false` | 设为 `true` 以允许 MCP 2026-07-28 通过 SSE 发送中间通知。简单调用可返回 JSON。默认仅发送最终结果。订阅流始终使用 SSE。 |
| `logger` | [日志记录器](logging.md) | 否 | 无 | 记录调用和轮次。 |
| `storage` | 函数 | 工具定义 `preview` 时 | 无 | 根据当前上下文确定[线程存储](../typescript/storage.md)。 |
| `preview` | Boolean | 否 | `true` | 宿主的审批策略。 |
| `approve` | 函数 | 带预览的操作 | 无 | 接收包含 `threadId` 和 `context` 的待审批提案，同步或异步返回布尔值。立即写入时省略。 |

从 `name` 到 `websiteUrl` 的字段标识服务器。MCP 2026-07-28 客户端通过 `_meta["io.modelcontextprotocol/serverInfo"]` 接收它们。使用旧版初始化握手的客户端会收到 `serverInfo`，位于 `initialize` 的结果中。

固定协议版本时[跳过发现](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle)的客户端需要缓存的服务器能力和说明，或通过 `server/discover` 请求获取它们。响应元数据中的服务器身份不包含这些信息。

## 为 MCP 自定义工具

将 `toolOptions` 与 `tools` 一同传入。使用注册名作为键。

```ts
const toolOptions = {
  tables: {
    title: 'Available tables',
    annotations: { openWorldHint: false },
  },
}
```

- `title`、`icons`、`annotations` 和 `_meta` 在 `tools/list` 中描述工具。Agent Inside 根据工具推导 `readOnlyHint` 并拒绝冲突值。注解不会授予访问权限。
- `requestInput` 在执行前接收官方 SDK 的 `mcpReq`。返回 `InputRequiredResult` 以请求根目录、采样或征询用户输入。返回 `undefined` 以继续。不要信任回复和回传的状态。只有宿主的 `approve` 回调能批准待处理变更。
- `content` 接收已验证结果的副本。返回 MCP 内容块，例如文本、图片、音频、资源链接或嵌入的资源。原始结果仍可通过 `structuredContent` 获取。若渲染抛出异常，客户端将收到默认 JSON 文本和操作结果。

## 保护请求状态

对于通过处理程序接收的[多轮请求](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)，若入口是 `handle()`，Agent Inside 会自动签署传出的 `requestState` 并在回传时验证。在 `requestInput` 中，使用 `req.requestState()` 读取已验证的值。客户端可以读取签名状态，请勿包含机密。每轮均重新检查调用者的身份和访问权限。

状态在 10 分钟后过期。若值、目标或参数发生变化，工具执行前会返回 `-32602`。如需在重启后或跨副本继续，请使用相同的服务器名称并在 `requestStateKey` 中提供相同密钥（至少 32 个随机字节）。两种 SDK 的传输格式不同，请将所有轮次路由到同一语言的实现。

以下两种途径不受自动保护。

- `register()` 将工具添加到宿主的 `McpServer`，但不安装请求状态保护。宿主必须配置 `requestState.verify`，并使用匹配的编解码器为传出状态签名。设置 `requestStateKey`（位于 `createMcpServer()` 上）不会影响宿主的服务器。
- 通过 `ctx.use()` 注册的扩展中间件在验证前运行。若未调用 `next()` 就返回响应，扩展必须验证它使用的所有传入 `requestState` 并签署返回的状态。

## 添加服务器能力

SDK 会调用 `configure`，时机是每次通过 `handle()` 新建服务器以及调用 `register()` 时。仅注册调用者有权访问的能力。Agent Inside 工具上的 `enabled` 检查不适用于自行注册的资源或提示。

使用 `configure` 调用官方的高级 `McpServer` 注册方法。扩展也可通过 `ctx.mcp.registerTool()` 注册原生工具。请自行检查这些工具的访问权限。

如需发送变更通知，将 `InMemoryServerEventBus` 实例传给 `subscriptions` 并在该实例上发布事件。总线仅供有权查看相同事件的调用者使用。设置 `cacheHints` 时，确保各调用者的专属结果保持私密。

HTTP 适配器仅确认客户端请求且受支持的通知类型。旧版连接不声明订阅支持，也不接收缓存提示。

参阅[协议测试](../../test/protocol.mjs)中的菜单资源、提示、参数补全和订阅。

## 处理请求并注册工具

对于检查权限的工具，请在两个方法的第二个参数中包含 `context`。对每个发往 `handle()` 的请求验证用户身份。`register()` 方法在注册时决定公开哪些工具，因此用户或权限范围改变时请重新注册。

| 方法 | 必需参数 | 返回值 |
| --- | --- | --- |
| `handle(request, { context })` | Fetch 的 `request` | `Promise<Response>` |
| `register(server, { context })` | 现有的 MCP `server` | 已注册的 `McpServer` |

请求额外输入时，`handle()` 和 `register()` 均需 MCP 2026-07-28 或更高版本。如果 `requestInput` 向旧版客户端请求输入，工具会返回 `isError: true`，不联系客户端或执行工具。缺少所请求能力的新版客户端会收到 JSON-RPC 错误 `-32021`。

- [TypeScript 参考](@agent-inside.mcp.md#createmcpserver)
- [注册测试](../../test/mcp-read.mjs)
