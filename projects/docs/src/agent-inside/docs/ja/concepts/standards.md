---
title: "標準規格"
sourceRevision: 9ba1de8db7229e608bc7b0e791601a466fa6941334ad3e2fef7a0957af20e23e
---

ツールは値をローカルで検証します。モデルや MCP クライアントには、送信できる値の説明も必要です。Agent Inside は [TypeScript のスキーマ](../typescript/README.md#schemas)または [Python の型注釈](../python/README.md#schemas)から、検証と説明の両方を導き出します。

[チャットのエンドポイント](../guides/http.md)は TypeScript では Fetch、Python では ASGI を使います。リクエストの認証方法と会話の保存方法はアプリが決めます。

外部クライアントは [MCP ツール](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)を使い、独自のエージェントループを実行します。[MCP の認可](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)は保護されたリソースへのアクセスを扱います。アプリは操作ごとに権限を確認し、個別の変更について[承認](approval.md)を取得します。
