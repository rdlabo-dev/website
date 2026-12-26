---
title: "MCP 身份验证与授权（TypeScript）"
sourceRevision: b129683508ca09f039ce0eee6be68942ef85d94dd24cef5cc7c80358b821a344
---

允许能连接 MCP 服务器的所有人查询余位，但仅向预订人提供预订详情。

MCP 客户端询问“预订 B42 是几个人？”时，服务器如何识别用户并检查权限？

## 身份验证与授权的工作原理

身份验证确认谁发送了请求，授权决定该用户能做什么。

| 问题 | 检查位置 | 预订 B42 示例 |
| --- | --- | --- |
| 谁在查询？ | 应用的身份验证系统 | 将已验证身份映射到用户 U1 |
| 用户能查询预订吗？ | `enabled` | 检查 U1 是否有读取预订的权限 |
| 用户能查看这笔预订吗？ | `execute` | 检查 B42 是否属于 U1 |

若应用已完成请求身份验证，可直接将已验证的用户信息传给工具。若接受 OAuth 访问令牌，请先[验证令牌](#protect-the-mcp-server-with-oauth)。

## 向工具传递已验证的用户信息

### 识别用户

保留 [`tables` 余位查询工具](README.md#define-a-tool)，替换创建 MCP 服务器的代码。

`resolveGuest()` 接收由应用信任的身份验证系统验证的标识符，返回用户 ID 和当前权限。这里用三个示例用户代替用户数据库。

```ts id=authorization-resolve-guest
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const guests = new Map<string, Context>([
  ['guest-1', { userId: 'U1', permission: 'readonly' }],
  ['guest-2', { userId: 'U2', permission: 'readonly' }],
  ['guest-3', { userId: 'U3', permission: 'none' }],
])

function resolveGuest(subject: unknown): Context | undefined {
  return typeof subject === 'string' ? guests.get(subject) : undefined
}
```

### 限制用户可调用的工具

对于 `getBooking` 工具，将 `enabled` 设为 `canRead`。仅当用户可以读取预订时，此函数才返回 `true`。

```ts id=authorization-can-read
function canRead(context: Context) {
  return context.permission === 'readonly' || context.permission === 'readwrite'
}
```

对于用户 U3，`tools/list` 只显示 `tables`。即使直接请求 `getBooking`（通过 `tools/call`），也不能运行该工具。

### 检查预订归属

U1 和 U2 都有权读取预订。要只返回当前用户的预订，查询时请同时使用客户端提供的预订 ID 和服务器确定的用户 ID。

```ts id=authorization-get-booking
import type { ToolContext } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'

const bookings = [{ id: 'B42', userId: 'U1', guests: 2, total: 100 }]

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: canRead,
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute({ bookingId }, { context }: ToolContext<Context>) {
    const booking = bookings.find(b => b.id === bookingId && b.userId === context.userId)
    if (!booking) {
      throw new Error('Booking not found')
    }
    return { guests: booking.guests, total: booking.total }
  },
})

const tools = { tables, getBooking }
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

<!-- text=authorization-middleware -->
应用验证每个请求后，将请求和已验证的标识符传给 `handleAuthenticated()`。若允许通过工具参数传入用户 ID 或权限，调用者便可冒充他人。

```ts id=authorization-authenticated-request
async function handleAuthenticated(request: Request, subject: unknown) {
  const context: Context | undefined = resolveGuest(subject)
  if (!context) {
    return new Response(null, { status: 403 })
  }
  return server.handle(request, { context })
}
```

使用 `guest-1` 时，查询返回总价 100 美元的两人预订。使用 `guest-2` 时，同一预订 ID 没有匹配结果，调用者既看不到人数也看不到价格。

## 使用 OAuth 保护 MCP 服务器

<!-- text=authorization-install -->
使用 `protectMcp()`（来自 `@agent-inside/auth`）接受外部 AI 应用的访问令牌。

```sh id=authorization-install-auth
npm install @agent-inside/auth
```

### 验证访问令牌

使用应用的身份验证系统实现令牌验证。本例假设 `./auth` 模块导出对象 `verifier`，该对象实现 `OAuthTokenVerifier`。

<!-- text=authorization-verifier -->
`verifier.verifyAccessToken(token)` 验证 Bearer 令牌签名或使用令牌内省。它检查签发方是否可信、令牌是否过期，并拒绝无效令牌。成功时返回以下字段。

<!-- text=authorization-claims -->
| 字段 | 示例值 |
| --- | --- |
| `token` | 已验证的访问令牌 |
| `clientId` | 外部 AI 应用的客户端 ID |
| `resource` | 令牌的目标资源 `new URL('https://example.org/mcp')` |
| `scopes` | 授予的权限范围 `['booking']` |
| `expiresAt` | 到期时间，以 Unix 秒计 |
| `extra` | `{ sub: 'guest-1' }` 中已验证的用户标识符 |

从验证结果中读取资源和权限范围。若令牌缺少 `audience`，请拒绝它。切勿代调用者填写预期 URL。

### 识别已通过身份验证的用户

<!-- text=authorization-scopes -->
`protectMcp()` 检查令牌的目标资源和所需权限范围，然后移除原始令牌，将验证结果传给处理程序。`clientId` 标识客户端应用。用验证器保存在 `extra.sub` 中的值识别用户。

```ts id=authorization-protect-mcp
import { protectMcp } from '@agent-inside/auth'
import { verifier } from './auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier,
  scopes: ['booking'],
}, async (request, identity) => {
  return handleAuthenticated(request, identity.extra?.sub)
})
```

### 连接 MCP 服务器

<!-- text=authorization-resource -->
将 MCP 客户端指向 `resource` 中设置的 URL。客户端从授权服务器获取访问令牌，并通过 `Authorization` 请求头发送。请勿将令牌放入工具参数、对话历史或模型输入。

本例中整个端点都要求 `booking` 权限范围。要允许未经身份验证的余位查询，请在其他 URL 公开单独的服务器，仅注册 `tables`。

## 配置公共 URL

<!-- text=authorization-paths -->
将两条路径都路由到分配给 `fetch` 的处理程序。

- `/mcp` 接收 MCP 请求。
- `/.well-known/oauth-protected-resource/mcp` 返回资源及其授权服务器的元数据。

<!-- text=authorization-host -->
`protectMcp()` 对照公共 URL 检查请求 URL。在代理后方，请使用可信公共源重建请求 URL 并保留原始 `Origin` 请求头。在应用中限制请求速率和输入大小。

## 验证部署

将 MCP 客户端指向 `https://example.org/mcp`，切换不同用户。用 `tools/list` 列出工具，再通过 `tools/call` 将 `{ "bookingId": "B42" }` 传给 `getBooking`。

<!-- text=authorization-checks -->
| 检查项 | 预期结果 |
| --- | --- |
| 向元数据路径发送 GET 请求 | 资源的公共 URL 和授权服务器 URL |
| 省略令牌或发送其他资源的令牌 | 401 |
| 发送缺少 `booking` 权限范围的有效令牌 | 403 |
| 发送未映射到已知用户的有效令牌 | 403 |
| 发送已验证的请求，在 `Origin` 请求头中指定其他来源 | 403 |
| U1 查询 B42 | 两人，总价 100 美元 |
| U2 查询 B42 | 工具错误，无预订详情 |
| U3 列出工具 | 只显示 `tables` |

参阅[令牌验证和元数据测试](../../test/auth.mjs)。

## 小结

MCP 服务器通过 `context` 向工具传入已验证的用户信息。无论应用直接验证请求还是接受 OAuth 令牌，`getBooking` 都会检查读取权限和归属，确保用户只能看到自己的预订。
