---
title: "保护工具并请求变更"
sourceRevision: fc98b6a687aac3e91e26d7ac55325fe0da08b694b7c08ac6faaaf9ca6f97cb48
---

从[只读服务器](README.md#expose-the-same-lookup-over-mcp)开始。每次调用都要提供可信的宿主上下文。如果应用已经验证了调用者身份，可以直接传入该上下文，跳过 OAuth 配置。

## 使用现有的 OAuth 签发方

签发方的验证器必须验证签名或进行令牌内省，检查签发方、有效期和声明，并返回**实际的**资源和权限范围。如果令牌缺少受众信息，切勿自行填入预期受众。MCP SDK 会检查资源和所需的权限范围。将已验证的身份映射到应用中的当前权限。不要将令牌放入工具参数、线程数据或模型输入中。请保持宿主的速率限制处于启用状态。

要使用此验证器，请运行 `npm install @agent-inside/auth@0.3.0`。将资源路径和相应的元数据路径都路由到此 Fetch 处理程序。遵循官方 OAuthTokenVerifier 契约。凭据无效时，验证器应返回 SDK 的令牌无效错误。

```ts
import { protectMcp } from '@agent-inside/auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier, scopes: ['booking'],
}, async (request, identity) => {
  const context = await resolveGuest(identity)
  return server.handle(request, { context })
})
```

只使用一个可信的签发方。若请求访问特定客人的数据却没有用户身份，请拒绝请求。测试 `/.well-known/oauth-protected-resource/mcp` 的发现功能，以及受众无效（401）和权限范围不足（403）的情况。参见 [Fetch 测试](../../test/auth.mjs)。

## 在宿主中审批变更

复用聊天中的[预订工具](drafts.md#from-a-question-to-a-confirmed-change)。与负责恢复变更的智能体共用同一套工具、存储和契约版本。这里由宿主获取[审批决定](../concepts/approval.md)。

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

恢复时，使用同一位获授权所有者的身份调用 `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })`。MCP 服务器版本也用于标识已存储的契约。版本不同会返回 `thread_conflict`。切换前请使用原版本处理完尚未完成的操作。

宿主必须在等待前记录线程 ID，在可信界面中显示完整方案，并用布尔值返回这位已验证身份的用户对该方案的决定。切勿接受 MCP 参数中的审批标志。该流程不会运行模型。拒绝后会返回拒绝回执。批准变更后，系统会重新检查权限、修订版本、条款和有效期，并在调度前保存操作认领记录。只有状态和公开回执文本会通过 MCP 传输。

发生错误或断开连接时，**不要再次发起 tools/call**。请使用[宿主的智能体](drafts.md#from-a-question-to-a-confirmed-change)重新打开已记录的线程。新的 MCP 调用会创建另一份方案。请先[核实原回执](../concepts/recovery.md)。任何 MCP 客户端响应，包括仅通过 elicitation 收集的回复，都不能作为与身份绑定的审批。确认与恢复由宿主负责。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

在上面的适配器上调用 `server.register(existingMcpServer, { context })`。每个授权范围使用一个 SDK 服务器。注册时选定可见的工具，使用时会再次检查权限。作用域发生变化时请重新构建服务器。若与原生工具一起使用，请确保名称不重复。

参见[注册测试](../../test/mcp-read.mjs)。
