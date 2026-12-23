---
title: "MCP の認可"
sourceRevision: c3365f29b7672ad28dfede50d1953c88347428a5b6c3d0df481f6f6e3f76ee7e
---

アクセストークンで予約サーバーを呼び出せても、**どの予約**を読み取ったり変更したりできるかは、アプリが判断する必要があります。

ホストですでにリクエストを検証している場合は、検証済みの本人情報を最新の権限に対応付け、そのコンテキストを [TypeScript](../typescript/mcp.md) または [Python](../python/mcp.md) サーバーに渡します。Bearer トークンをツールの引数、スレッドデータ、モデル入力に含めないでください。

## ホストの責務

信頼できるホストだけにルーティングし、プロキシを経由しても Origin を保持し、信頼できる公開オリジンから Fetch の URL を構築します。どちらのアダプターも許可されていない Origin には HTTP 403 を返します。レート制限を適用して入力を検証し、出力ではサニタイズ済みのフィールドだけを公開します。MCP の各ツールは明示的に有効化し、実行時にサービス側で権限を再確認します。

TypeScript では `protectMcp` がリクエスト URL を保護対象のリソースと照合します。信頼できる公開ホスト宛てのリクエストだけを Fetch に渡してください。Python では MCP トランスポートの Host 許可リストを使います。OAuth を使う場合の既定値は `resource_server_url` のホスト名と、既定以外のポートがあればその番号です。OAuth を使わない場合は空でない `allowed_hosts` リストを渡します。信頼できるプロキシを経由する場合は、リストを明示して既定値を上書きできます。

## OAuth

保護されたリソースには信頼できる発行者を使い、ホスト側のレート制限を維持します。

1. 署名を検証するか、イントロスペクションを使います。発行者、有効期限、クレームを確認します。
2. トークンの実際のリソースとスコープを返します。オーディエンスが欠けていても期待値を補ってはいけません。
3. リソースと必要なスコープは MCP SDK に検証させます。利用者固有のアクセスにはユーザーの本人情報を必須とします。

## TypeScript

`protectMcp` に以下のオプションを渡し、続けて非同期ハンドラーを指定します。ハンドラーは Fetch リクエストと、生のトークンを取り除いた検証済みの本人情報を受け取り、レスポンスを返します。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `resource` | URL | はい | — | 公開 HTTPS MCP エンドポイント。 |
| `issuer` | URL | はい | — | 信頼できる HTTPS 認可サーバー。 |
| `verifier` | OAuthTokenVerifier | はい | — | Bearer トークンを検証します。 |
| `scopes` | string[] | いいえ | `[]` | アクセスに必要なスコープ。 |

この検証処理では `npm install @agent-inside/auth` を実行します。リソースとそのメタデータのパスを両方ともこの Fetch ハンドラーにルーティングします。公式の OAuthTokenVerifier 契約に従い、認証情報が無効な場合は検証処理から SDK の無効トークンエラーを返します。MCP の `server` と、検証済みの本人情報をアプリの権限に対応付ける `resolveGuest` 関数を用意します。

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

wheel の MCP オプションを使います。公式 Python SDK がミドルウェアとリソースのメタデータを提供します。SDK の TokenVerifier と AuthSettings は一緒に指定します。ホストが `tools`、`verifier`、`resolve_guest` を用意します。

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

## デプロイを検証する

| 確認項目 | 期待する応答 |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | 公開 MCP リソースのメタデータ |
| 別のオーディエンス向けのトークン | 401 |
| 有効だが予約スコープのないトークン | 403 |

[Fetch テスト](../../test/auth.mjs)と [ASGI テスト](../../test/mcp_change.py)を参照してください。
