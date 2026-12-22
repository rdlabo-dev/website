---
title: "MCP の認可"
sourceRevision: 1d5b5ef623f05f0d786cb3d7fb158596606a5b42eea5925bbdcc9a628a088f01
---

リクエストごとに、認証済みの呼び出し元の情報からツールのコンテキストを作ります。ホストですでに呼び出し元を検証している場合は、[TypeScript](../typescript/mcp.md) または [Python](../python/mcp.md) のサーバーに直接コンテキストを渡してください。

## OAuth

発行者の検証処理では、署名またはイントロスペクションの結果、発行者、有効期限、クレームを検証し、**実際の**リソースとスコープを返す必要があります。オーディエンスがないトークンに期待値を補ってはいけません。MCP SDK はリソースと必須スコープを確認します。検証した本人情報をアプリの現在の権限に対応付けます。ツールの引数、スレッドデータ、モデル入力にトークンを含めないでください。ホストのレート制限は有効にしておきます。

## TypeScript

この検証処理では `npm install @agent-inside/auth@0.3.0` を実行します。リソースとそのメタデータのパスを両方ともこの Fetch ハンドラーにルーティングします。公式の OAuthTokenVerifier 契約に従い、認証情報が無効な場合は検証処理から SDK の無効トークンエラーを返します。MCP の `server` と、検証済みの本人情報をアプリの権限に対応付ける `resolveGuest` 関数を用意します。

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

wheel の MCP オプションを使います。公式 Python SDK がミドルウェアとリソースのメタデータを提供します。SDK の TokenVerifier と AuthSettings は一緒に指定します。ホストが `tools`、`verifier`、`resolve_guest` を用意します。

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## デプロイを検証する

信頼する発行者は 1 つに限定し、ユーザーの本人情報がない場合は利用者固有のアクセスを拒否します。`/.well-known/oauth-protected-resource/mcp` でのディスカバリー、無効なオーディエンス（401）、スコープ不足（403）をテストします。[Fetch テスト](../../test/auth.mjs)と [ASGI テスト](../../test/mcp_change.py)を参照してください。
