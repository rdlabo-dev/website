---
title: "標準規格"
sourceRevision: e116e2d3be07c31ca5ad2bb8cfce3c62403d284aa94cfd0eee9d7e82aed019c5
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
