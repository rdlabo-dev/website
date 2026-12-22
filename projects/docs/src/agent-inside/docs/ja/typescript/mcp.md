---
title: "ツールを保護して変更を依頼する"
sourceRevision: fc98b6a687aac3e91e26d7ac55325fe0da08b694b7c08ac6faaaf9ca6f97cb48
---

[読み取り専用サーバー](README.md#expose-the-same-lookup-over-mcp)から始めます。呼び出しごとにホストの信頼できるコンテキストを渡します。アプリですでに呼び出し元を検証している場合は、そのコンテキストを直接渡して OAuth の設定を省略できます。

## 既存の OAuth 発行者を使う

発行者の検証処理では、署名またはイントロスペクションの結果、発行者、有効期限、クレームを検証し、**実際の**リソースとスコープを返す必要があります。オーディエンスがないトークンに期待値を補ってはいけません。MCP SDK はリソースと必須スコープを確認します。検証した本人情報をアプリの現在の権限に対応付けます。ツールの引数、スレッドデータ、モデル入力にトークンを含めないでください。ホストのレート制限は有効にしておきます。

この検証処理では `npm install @agent-inside/auth@0.3.0` を実行します。リソースとそのメタデータのパスを両方ともこの Fetch ハンドラーにルーティングします。公式の OAuthTokenVerifier 契約に従い、認証情報が無効な場合は検証処理から SDK の無効トークンエラーを返します。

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

信頼する発行者は 1 つに限定し、ユーザーの本人情報がない場合は利用者固有のアクセスを拒否します。`/.well-known/oauth-protected-resource/mcp` でのディスカバリー、無効なオーディエンス（401）、スコープ不足（403）をテストします。[Fetch テスト](../../test/auth.mjs)を参照してください。

## ホストで変更を承認する

チャットの[予約ツール](drafts.md#from-a-question-to-a-confirmed-change)を使います。変更を復旧するエージェントと同じツール、ストレージ、契約バージョンを共有します。ここではホストが[承認](../concepts/approval.md)を取得します。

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

復旧するには、同じ認可済み所有者で `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` を呼びます。MCP サーバーのバージョンは保存済みの契約も識別します。異なるバージョンでは `thread_conflict` が返ります。切り替え前に、元のバージョンで未完了の操作を解決してください。

ホストは待機に入る前にスレッド ID を記録し、信頼できる UI で提案全体を表示して、その認証済みユーザーの判断を真偽値で返します。MCP の引数で承認フラグを受け取ってはいけません。この経路ではモデルを実行しません。拒否した場合は拒否の記録が返ります。承認された場合は権限、リビジョン、条件、有効期限を再確認し、処理の引き受けを保存してから実行を依頼します。MCP を通るのはステータスと処理記録の公開テキストだけです。

エラーや切断が発生しても **tools/call を再送しないでください**。[ホストのエージェント](drafts.md#from-a-question-to-a-confirmed-change)で記録済みのスレッドを開き直します。新しい MCP 呼び出しは別の提案を作成します。まず[元の処理記録を確認](../concepts/recovery.md)します。入力要求への回答を含め、MCP クライアントの応答だけでは本人に結び付いた承認になりません。確認と復旧はホストが担当します。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソースやプロンプトの管理はホストが担当します。

上記のアダプターで `server.register(existingMcpServer, { context })` を呼びます。認可されたスコープごとに SDK サーバーを 1 つ使います。公開するツールは登録時に選択し、使用時に再度アクセス権を確認します。スコープが変わったらサーバーを作り直します。ネイティブツールも含めて名前が重複しないようにします。

[登録テスト](../../test/mcp-read.mjs)を参照してください。
