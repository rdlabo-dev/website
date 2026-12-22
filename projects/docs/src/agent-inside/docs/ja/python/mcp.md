---
title: "ツールを保護して変更を依頼する"
sourceRevision: f74dca4c5798c18cf86ba3f10d3c8b8552c9485c5e0f042198eaaba10032fcd9
---

[読み取り専用サーバー](README.md#expose-the-same-lookup-over-mcp)から始めます。呼び出しごとにホストの信頼できるコンテキストを渡します。アプリですでに呼び出し元を検証している場合は、そのコンテキストを直接渡して OAuth の設定を省略できます。

## 既存の OAuth 発行者を使う

発行者の検証処理では、署名またはイントロスペクションの結果、発行者、有効期限、クレームを検証し、**実際の**リソースとスコープを返す必要があります。オーディエンスがないトークンに期待値を補ってはいけません。MCP SDK はリソースと必須スコープを確認します。検証した本人情報をアプリの現在の権限に対応付けます。ツールの引数、スレッドデータ、モデル入力にトークンを含めないでください。ホストのレート制限は有効にしておきます。

wheel の MCP オプションを使います。公式 Python SDK がミドルウェアとリソースのメタデータを提供します。SDK の TokenVerifier と AuthSettings は一緒に指定します。

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

信頼する発行者は 1 つに限定し、ユーザーの本人情報がない場合は利用者固有のアクセスを拒否します。`/.well-known/oauth-protected-resource/mcp` でのディスカバリー、無効なオーディエンス（401）、スコープ不足（403）をテストします。[ASGI テスト](../../test/mcp_change.py)を参照してください。

## ホストで変更を承認する

チャットの[予約ツール](drafts.md#from-a-question-to-a-confirmed-change)を使います。変更を復旧するエージェントと同じツール、ストレージ、契約バージョンを共有します。ここではホストが[承認](../concepts/approval.md)を取得します。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

復旧するには、同じ認可済み所有者で `await Agent(**options).thread(id=thread_id).restore(context=context)` を呼びます。MCP サーバーのバージョンは保存済みの契約も識別します。異なるバージョンでは `thread_conflict` が返ります。切り替え前に、元のバージョンで未完了の操作を解決してください。

ホストは待機に入る前にスレッド ID を記録し、信頼できる UI で提案全体を表示して、その認証済みユーザーの判断を真偽値で返します。MCP の引数で承認フラグを受け取ってはいけません。この経路ではモデルを実行しません。拒否した場合は拒否の記録が返ります。承認された場合は権限、リビジョン、条件、有効期限を再確認し、処理の引き受けを保存してから実行を依頼します。MCP を通るのはステータスと処理記録の公開テキストだけです。

エラーや切断が発生しても **tools/call を再送しないでください**。[ホストのエージェント](drafts.md#from-a-question-to-a-confirmed-change)で記録済みのスレッドを開き直します。新しい MCP 呼び出しは別の提案を作成します。まず[元の処理記録を確認](../concepts/recovery.md)します。入力要求への回答を含め、MCP クライアントの応答だけでは本人に結び付いた承認になりません。確認と復旧はホストが担当します。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソースやプロンプトの管理はホストが担当します。

`register_tools` を `agent_inside.mcp` からインポートします。SDK の低レベルの Server で `register_tools(server, tools=tools, context=resolve_guest)` を呼びます。コールバックはリクエストを受け取りますが、ローカルトランスポートでは存在しない場合もあります。アダプターが両方のツールハンドラーを管理するため、すでにツールを扱うサーバーは拒否されます。アクションには上記のように `storage` と `approve` を渡し、サーバーのバージョンを契約バージョンに合わせます。

[登録テスト](../../test/mcp_read.py)を参照してください。

`x-mcp-header` パラメーターがあるツールでは、`Server.get_tool_input_schema` は未設定にします。MCP SDK が呼び出し元から見えるツールに照らしてリクエストを検証します。独自の検索を指定するとこの確認が置き換わります。
