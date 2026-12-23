---
title: "MCP 授权"
sourceRevision: c3365f29b7672ad28dfede50d1953c88347428a5b6c3d0df481f6f6e3f76ee7e
---

有了访问令牌，调用者或许就能访问预订服务器。应用仍需决定对方可以读取或修改**哪一笔预订**。

如果宿主已验证请求，请将已核实的身份映射到最新权限，并将相应上下文传给 [TypeScript](../typescript/mcp.md) 或 [Python](../python/mcp.md) 服务器。请勿将 Bearer 令牌放入工具参数、线程数据或模型输入中。

## 宿主的职责

仅为可信主机路由请求，确保请求经过代理时保留 Origin，并根据可信的公共源构建 Fetch URL。对于不允许的 Origin，两种适配器都会返回 HTTP 403。请实施速率限制、验证输入，并且仅公开经过安全处理的输出字段。为 MCP 显式启用每个工具，执行时在服务中重新检查权限。

TypeScript 在 `protectMcp` 中对照受保护资源检查请求 URL。只将发往可信公共主机的请求路由到 Fetch。Python 使用 MCP 传输层的 Host 允许列表。使用 OAuth 时，默认采用 `resource_server_url` 的主机及非默认端口。不使用 OAuth 时，传入非空的 `allowed_hosts` 列表。通过可信代理路由时，显式列表会覆盖默认值。

## OAuth

对于受保护的资源，请使用可信的签发方。

1. 验证签名或进行令牌内省。检查签发方、有效期和声明。
2. 返回令牌的实际资源和权限范围。如果令牌缺少受众信息，切勿自行填入预期受众。
3. 让 MCP SDK 检查资源和所需的权限范围。访问特定客人的数据时必须提供用户身份。

## TypeScript

向 `protectMcp` 传入以下选项，再传入异步处理程序。处理程序接收 Fetch 请求和已移除原始令牌的已验证身份，并返回响应。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `resource` | URL | 是 | — | 公开的 HTTPS MCP 端点。 |
| `issuer` | URL | 是 | — | 可信的 HTTPS 授权服务器。 |
| `verifier` | OAuthTokenVerifier | 是 | — | 验证 Bearer 令牌。 |
| `scopes` | string[] | 否 | `[]` | 访问所需的权限范围。 |

要使用此验证器，请运行 `npm install @agent-inside/auth`。将资源路径和相应的元数据路径都路由到此 Fetch 处理程序。遵循官方 OAuthTokenVerifier 契约。凭据无效时，验证器应返回 SDK 的令牌无效错误。请提供 MCP `server` 和一个将已验证身份映射到应用权限的 `resolveGuest` 函数。

```ts
import { protectMcp } from '@agent-inside/auth'
import { resolveGuest, verifier } from './auth'
import { server } from './mcp-server'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier, scopes: ['booking'],
}, async (request, identity) => {
  const context = await resolveGuest(identity)
  return server.handle(request, { context })
})
```

## Python

安装 wheel 包的 MCP 可选依赖。官方 Python SDK 提供中间件和资源元数据。请同时提供该 SDK 的 TokenVerifier 和 AuthSettings。宿主负责提供 `tools`、`verifier` 和 `resolve_guest`。

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server
from auth import resolve_guest, verifier
from tools import tools

app = create_mcp_server("venue", version="1", tools=tools,
    context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## 验证部署

| 检查项 | 预期响应 |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | 公开 MCP 资源的元数据 |
| 受众不符的令牌 | 401 |
| 缺少 booking 权限范围的有效令牌 | 403 |

参见 [Fetch 测试](../../test/auth.mjs)和 [ASGI 测试](../../test/mcp_change.py)。
