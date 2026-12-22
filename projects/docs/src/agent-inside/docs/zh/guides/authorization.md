---
title: "MCP 授权"
sourceRevision: 1d5b5ef623f05f0d786cb3d7fb158596606a5b42eea5925bbdcc9a628a088f01
---

每次请求都根据经过身份验证的调用者构建工具上下文。如果宿主已经验证了调用者身份，可将上下文直接传给 [TypeScript](../typescript/mcp.md) 或 [Python](../python/mcp.md) 服务器。

## OAuth

签发方的验证器必须验证签名或进行令牌内省，检查签发方、有效期和声明，并返回**实际的**资源和权限范围。如果令牌缺少受众信息，切勿自行填入预期受众。MCP SDK 会检查资源和所需的权限范围。将已验证的身份映射到应用中的当前权限。不要将令牌放入工具参数、线程数据或模型输入中。请保持宿主的速率限制处于启用状态。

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

只使用一个可信的签发方。若请求访问特定客人的数据却没有用户身份，请拒绝请求。测试 `/.well-known/oauth-protected-resource/mcp` 的发现功能，以及受众无效（401）和权限范围不足（403）的情况。参见 [Fetch 测试](../../test/auth.mjs)和 [ASGI 测试](../../test/mcp_change.py)。
