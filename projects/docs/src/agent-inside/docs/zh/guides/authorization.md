---
title: "MCP 授权"
sourceRevision: e853d90883df14ca99d65b89ff61213b66d4f25daba1c1e1efd1c2323b94de18
---

有了访问令牌，调用者或许就能访问预订服务器。应用仍需决定对方可以读取或修改**哪一笔预订**。

如果宿主已验证请求，请将已核实的身份映射到最新权限，并将相应上下文传给 [TypeScript](../typescript/mcp.md) 或 [Python](../python/mcp.md) 服务器。请勿将 Bearer 令牌放入工具参数、线程数据或模型输入中。

## OAuth

对于受保护的资源，请使用可信的签发方，并由宿主实施速率限制。

1. 验证签名或进行令牌内省。检查签发方、有效期和声明。
2. 返回令牌的实际资源和权限范围。如果令牌缺少受众信息，切勿自行填入预期受众。
3. 让 MCP SDK 检查资源和所需的权限范围。访问特定客人的数据时必须提供用户身份。

## TypeScript

要使用此验证器，请运行 `npm install @agent-inside/auth@0.3.0`。将资源路径和相应的元数据路径都路由到此 Fetch 处理程序。遵循官方 OAuthTokenVerifier 契约。凭据无效时，验证器应返回 SDK 的令牌无效错误。请提供 MCP `server` 和一个将已验证身份映射到应用权限的 `resolveGuest` 函数。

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

## Python

安装 wheel 包的 MCP 可选依赖。官方 Python SDK 提供中间件和资源元数据。请同时提供该 SDK 的 TokenVerifier 和 AuthSettings。宿主负责提供 `tools`、`verifier` 和 `resolve_guest`。

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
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
