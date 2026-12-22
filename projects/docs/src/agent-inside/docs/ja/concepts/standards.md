---
title: "標準規格"
sourceRevision: 712b0a8dde62bd0688a936a41e913cc3419857b1c0575022734d762538430950
---

Agent Inside はアプリがすでに実装している契約を使います。既存の検証処理、HTTP ルート、ID プロバイダーをそのまま利用できます。

## Standard Schema と JSON Schema

バリデーターは値を検証します。モデルや MCP クライアントには、送信できる値の説明も必要です。TypeScript ではスキーマがその両方を提供できます。

直接の読み取りには [Standard Schema V1](https://standardschema.dev/) を使います。モデル、構造化応答、MCP には Standard JSON Schema V1 も必要です。[スキーマの選択肢](../typescript/README.md#schemas)を参照してください。[ArkType の例](../../test/standard.mjs)では Zod をインストールせずに HTTP を試します。

## Python の型ヒント

SDK は[関数の型注釈](../python/README.md#schemas)から入力と出力を導き出します。docstring は関数の役割をモデルに伝えます。レコードの場合は [TypedDict](../../test/tools.py) で公開フィールドを記述します。

## Web 標準

TypeScript のエージェントは Fetch の `Request` を受け取り、`Response` を `agent.handle(request)` 経由で返します。Python のエージェントは ASGI の HTTP ルートに組み込めます。どちらも[同じチャットプロトコル](../guides/http.md)を使います。

## MCP と認可

[MCP のツールプロトコル](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)により、クライアントは公開されている操作を検出して呼び出せます。クライアントは独自のループを実行します。

保護されたリソースに対する [MCP の認可](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)には[既存の発行者](../guides/authorization.md)を使えます。呼び出し元がどのレコードにアクセスできるかはアプリが決めます。トークンだけで特定の変更を確定することはできません。

公式 SDK は [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) とネゴシエーションを扱います。両言語のバインディングは、検出対象を絞り、呼び出し時にアクセス権を再確認し、構造化出力を検証して JSON テキストを含めます。不正な結果は汎用のツールエラーになります。アクションには永続ストレージと[ホストでの承認](../guides/approval.md#mcp)が必要です。

## モデルへの接続

[AI SDK V4](https://ai-sdk.dev/providers/community-providers/custom-providers) と [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) はストリーミングなしでモデルの応答を返します。生成された引数はローカルで検証します。途中で切れたレビューでは呼び出しを許可できません。プロバイダーの認証情報と接続はアプリが管理します。
