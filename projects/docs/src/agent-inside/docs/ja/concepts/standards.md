---
title: "対応規格"
sourceRevision: "d8df449d9982066a3fb39092e321b271922f60fdc91efdfe17a0df517570ee3a"
---

Agent Inside はアプリですでに使っている可能性のある標準規格を採用しています。既存の入力検証、HTTP ルート、ID プロバイダーをそのまま使えます。

## Standard Schema と JSON Schema

バリデーターは値を検証します。モデルや MCP クライアントには、送信できる値の説明も必要です。TypeScript では 1 つのスキーマで両方に対応できます。

[Standard Schema V1](https://standardschema.dev/) 対応のバリデーターを使うと、アプリの入力検証をツールで再利用できます。Standard JSON Schema V1 にも対応していれば、SDK は同じ定義からモデルや MCP クライアント向けの説明を生成できます。[スキーマの選択](../reference/typescript-tools.md#schemas)を参照してください。

## Python の型ヒント

SDK は[関数の型注釈](../reference/python-tools.md#schemas)から入出力を導きます。関数の役割は docstring でモデルに伝え、レコードで公開するフィールドは [TypedDict](../../test/tools.py) で定義します。

## Web 標準

TypeScript の `agent.handle(request)` は Fetch の `Request` を受け取り、`Response` を返します。Python ではエージェントを ASGI の HTTP ルートにマウントできます。どちらも[同じチャットプロトコル](../examples/http.md)を使います。

## MCP と認可

[MCP のツール仕様](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)により、クライアントは公開された操作を見つけて呼び出せます。呼び出す順番はクライアントが決めます。

保護対象リソースの[既存のトークン発行者](../README.md#mcp)を [MCP の認可](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)に使えます。呼び出し元がアクセスできるレコードはアプリが決めます。トークンだけでは特定の変更を許可できません。

[Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) とプロトコルのネゴシエーションは公式 SDK が処理します。アプリはトランスポートを実装せずに既存のツールを MCP クライアントに公開できます。

## モデルへの接続

[AI SDK プロバイダー仕様](https://ai-sdk.dev/providers/community-providers/custom-providers)または [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) に対応したエンドポイントなら、同じツール定義と予約サービスのロジックを使いながらモデルを切り替えられます。
