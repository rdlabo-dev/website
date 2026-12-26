---
title: "TypeScript MCP の認証と認可"
sourceRevision: "b129683508ca09f039ce0eee6be68942ef85d94dd24cef5cc7c80358b821a344"
---

MCP サーバーに接続できる人なら誰でも空席を確認できるようにし、予約の詳細は予約者本人だけに公開します。

MCP クライアントが「予約 B42 は何人ですか？」と尋ねたとき、サーバーはどうやってユーザーを識別し、アクセス権を確認するのでしょうか。

## 認証と認可の仕組み

認証でリクエストの送信者を特定し、認可でそのユーザーに許可する操作を決めます。

| 確認すること | 確認箇所 | 予約 B42 の例 |
| --- | --- | --- |
| 依頼者は誰か | アプリの認証システム | 検証済みの本人情報をユーザー U1 に対応付ける |
| 予約を照会できるか | `enabled` | U1 に予約の読み取り権限があるか調べる |
| この予約を閲覧できるか | `execute` | U1 が予約 B42 の所有者か調べる |

アプリがリクエストを認証済みなら、検証済みのユーザー情報をツールに直接渡せます。OAuth アクセストークンを受け付ける場合は、先に[トークンを検証](#protect-the-mcp-server-with-oauth)します。

## 認証済みのユーザー情報をツールに渡す

### ユーザーを識別する

[空席照会ツール `tables`](README.md#define-a-tool) を残し、MCP サーバーの作成コードを置き換えます。

`resolveGuest()` はアプリが信頼する認証システムで検証済みの識別子を受け取り、ユーザー ID と現在の権限を返します。ここではユーザーデータベースの代わりに 3 人のサンプルユーザーを使います。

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

### ユーザーが呼び出せるツールを制限する

`getBooking` ツールの `enabled` に `canRead` を設定します。この関数はユーザーが予約を読み取れる場合だけ `true` を返します。

```ts id=authorization-can-read
function canRead(context: Context) {
  return context.permission === 'readonly' || context.permission === 'readwrite'
}
```

ユーザー U3 には `tools/list` で `tables` しか表示されません。`getBooking` を `tools/call` 経由で直接指定しても実行できません。

### 予約の所有者を確認する

U1 と U2 は両方とも予約の読み取り権限を持っています。現在のユーザーの予約だけを返すため、クライアントが渡した予約 ID とサーバーが確定したユーザー ID の両方で検索します。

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
アプリがリクエストごとに認証した後で、リクエストと検証済みの識別子を `handleAuthenticated()` に渡します。ユーザー ID や権限をツールの引数として受け取ると、呼び出し元が別人になりすませてしまいます。

```ts id=authorization-authenticated-request
async function handleAuthenticated(request: Request, subject: unknown) {
  const context: Context | undefined = resolveGuest(subject)
  if (!context) {
    return new Response(null, { status: 403 })
  }
  return server.handle(request, { context })
}
```

`guest-1` では 2 人で合計 100 ドルの予約が返ります。`guest-2` では同じ予約 ID でも一致せず、人数も料金も呼び出し元にはわかりません。

## OAuth で MCP サーバーを保護する

<!-- text=authorization-install -->
`protectMcp()`（`@agent-inside/auth` が提供）を使い、外部の AI アプリケーションからアクセストークンを受け取ります。

```sh id=authorization-install-auth
npm install @agent-inside/auth
```

### アクセストークンを検証する

アプリの認証システムを使ってトークンの検証を実装します。この例では `./auth` モジュールが `verifier` オブジェクトをエクスポートし、それが `OAuthTokenVerifier` を実装しているものとします。

<!-- text=authorization-verifier -->
`verifier.verifyAccessToken(token)` はベアラートークンの署名を検証するか、トークンイントロスペクションを使います。信頼できる発行元の有効期限内のトークンであることを確認し、無効なトークンを拒否します。成功すると次のフィールドを返します。

<!-- text=authorization-claims -->
| フィールド | 値の例 |
| --- | --- |
| `token` | 検証済みのアクセストークン |
| `clientId` | 外部 AI アプリのクライアント ID |
| `resource` | トークンの対象リソース `new URL('https://example.org/mcp')` |
| `scopes` | 付与されたスコープ `['booking']` |
| `expiresAt` | 秒単位の Unix 時刻で表した有効期限 |
| `extra` | 検証済みのユーザー識別子（`{ sub: 'guest-1' }`） |

検証結果からリソースとスコープを読み取ります。トークンに `audience` がなければ拒否します。呼び出し元に代わって期待する URL を補ってはいけません。

### 認証済みのユーザーを識別する

<!-- text=authorization-scopes -->
`protectMcp()` はトークンの対象リソースと必要なスコープを確認し、生のトークンを取り除いてからハンドラーに検証結果を渡します。`clientId` はクライアントアプリケーションを識別します。ユーザーの識別には検証処理が `extra.sub` に格納した値を使います。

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

### MCP サーバーに接続する

<!-- text=authorization-resource -->
MCP クライアントの接続先に `resource` で設定した URL を指定します。クライアントは認可サーバーからアクセストークンを取得し、`Authorization` ヘッダーで送ります。トークンはツール引数、会話履歴、モデル入力に含めないでください。

この例ではエンドポイント全体に `booking` スコープが必要です。認証なしで空席を調べられるようにするには `tables` だけを登録した別のサーバーを別 URL で公開します。

## 公開 URL を設定する

<!-- text=authorization-paths -->
両方のパスを `fetch` に割り当てたハンドラーにルーティングします。

- `/mcp` は MCP リクエストを受け付けます。
- `/.well-known/oauth-protected-resource/mcp` はリソースとその認可サーバーのメタデータを返します。

<!-- text=authorization-host -->
`protectMcp()` はリクエスト URL を公開 URL と照合します。プロキシの背後では信頼できる公開オリジンを使ってリクエスト URL を再構成し、元の `Origin` ヘッダーを維持します。アプリでレート制限と入力サイズ制限を適用してください。

## デプロイを検証する

MCP クライアントを `https://example.org/mcp` に接続し、ユーザーを切り替えます。`tools/list` でツールを一覧表示し、`tools/call` で `{ "bookingId": "B42" }` を `getBooking` に渡します。

<!-- text=authorization-checks -->
| 確認項目 | 期待する結果 |
| --- | --- |
| メタデータのパスに GET リクエストを送る | 公開リソース URL と認可サーバー URL |
| トークンを省略するか別のリソース用のトークンを送る | 401 |
| `booking` スコープのない有効なトークンを送る | 403 |
| 既知のユーザーに対応しない有効なトークンを送る | 403 |
| `Origin` ヘッダーに別のオリジンを指定した認証済みリクエストを送る | 403 |
| U1 が B42 を照会する | 2 人、合計 100 ドル |
| U2 が B42 を照会する | 予約の詳細を含まないツールエラー |
| U3 がツールを一覧表示する | `tables` のみ表示される |

[トークン検証とメタデータのテスト](../../test/auth.mjs)を参照してください。

## まとめ

MCP サーバーは `context` で認証済みユーザーの情報をツールに渡します。アプリで直接認証する場合も OAuth トークンを受け付ける場合も、`getBooking` が読み取り権限と所有者を確認するので、ユーザーは自分の予約だけを閲覧できます。
