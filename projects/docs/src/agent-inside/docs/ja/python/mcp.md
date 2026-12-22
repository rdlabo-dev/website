---
title: "MCP サーバー · Python"
sourceRevision: 82abab9683a4dbad93a1eec086bfaf342ae63343b92ab7e9ee05097a015a036a
---

[有効にしたツール](README.md#context-and-permissions)を MCP クライアントに公開します。クライアントは独自のループを実行します。サーバーにモデルは不要です。

`python -m pip install "agent-inside[mcp]==0.3.0"`

## create_mcp_server

アプリの公開ツール `tables` を使うには、`example.org` を自分のホストに置き換え、`app` を ASGI アプリとしてマウントします。

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

[リクエストを認証](../guides/authorization.md)し、非公開ツールには `context` コールバックを通じて最新のコンテキストを渡します。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソースやプロンプトの管理はホストが担当します。

`register_tools` を `agent_inside.mcp` からインポートします。SDK の低レベルの Server で `register_tools(server, tools=tools, context=resolve_guest)` を呼びます。コールバックはリクエストを受け取りますが、ローカルトランスポートでは存在しない場合もあります。アダプターが両方のツールハンドラーを管理するため、すでにツールを扱うサーバーは拒否されます。アクションには `storage` と `approve` を渡し、サーバーのバージョンを契約バージョンに合わせます。

[登録テスト](../../test/mcp_read.py)を参照してください。

`x-mcp-header` パラメーターがあるツールでは、`Server.get_tool_input_schema` は未設定にします。MCP SDK が呼び出し元から見えるツールに照らしてリクエストを検証します。独自の検索を指定するとこの確認が置き換わります。

## ホストで変更を承認する

利用者に尋ねる前にスレッド ID を記録します。変更を復旧するエージェントと[予約ツール](drafts.md#from-a-question-to-a-confirmed-change)、ストレージ、バージョンを共有します。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

切断後にツールを再度呼び出さないでください。復旧するには、同じ認可済み所有者で `await Agent(**options).thread(id=thread_id).restore(context=context)` を呼びます。

[ホストによる承認と復旧](../concepts/approval.md#mcp) · [Python リファレンス](../api/python.md#create_mcp_server)
