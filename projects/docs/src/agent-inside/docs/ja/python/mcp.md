---
title: "MCP サーバー · Python"
sourceRevision: 21ca9c69da2c82090bf0450504ccf06aea626911bce22c40760e5653d2d9c432
---

MCP クライアントはチャットエージェントを介さずに [`tables` ツール](README.md#read)を検出し、呼び出せます。クライアントは独自のループを実行します。サーバーにモデルは不要です。

```sh
python -m pip install "agent-inside[mcp]==0.3.0"
```

## create_mcp_server

公開するツールを渡します。公開検索の `tables` では `enabled=True` を設定しています。`enabled` を省略すると登録に失敗します。

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

### ASGI

ローカルでテストするには `allowed_hosts=["127.0.0.1:8000"]` を設定し、ツールとアプリを `restaurant.py` に保存します。Uvicorn をインストールした状態で `python -m uvicorn restaurant:app` を実行します。クライアントを `http://127.0.0.1:8000/mcp` に接続してください。

本番では実際のホストを使います。非公開ツールでは、リクエストごとに認証済みの呼び出し元を特定する `context` コールバックを指定してください。

呼び出し元の検証については [MCP の認可](../guides/authorization.md)を参照してください。

### クライアントから見える内容

クライアントがツール一覧を取得すると、`tables` が表示され、整数の `guests` 引数を取ることがわかります。検索例では `{"guests": 6}` を指定すると `20:00` だけが返ります。MCP 2026-07-28 をネゴシエーションしたクライアントは構造化コンテンツとして `["20:00"]` を受け取ります。旧クライアントには `{"result":["20:00"]}` が返ります。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソース、プロンプトはホストが管理します。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=tools, context=resolve_guest)
```

SDK の低レベルの `Server` を渡します。ローカルトランスポートではコンテキストのコールバックにリクエストが渡らない場合があります。登録時に一覧取得と呼び出しのハンドラーが設定され、すでにツールを扱うサーバーは拒否されます。アクションには `storage` と `approve` を指定し、契約バージョンをサーバーのバージョンに使います。

`x-mcp-header` パラメーターがある場合は `Server.get_tool_input_schema` を未設定にして、SDK が呼び出し元から見えるツールの中からスキーマを検索できるようにします。

## ホストで変更を承認する

MCP と復旧には同じ[予約ツール](drafts.md#define-an-action)、ストレージ、バージョンを使います。確認画面では、認証済みユーザーの判断を待つ前にスレッド ID を記録してください。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

### 失われた応答を復旧する

切断後に `tools/call` を繰り返してはいけません。同じ設定と所有者の最新のコンテキストで保存済みスレッドを開き直します。

```python
from agent_inside import Agent

actions = Agent(**options)
result = await actions.thread(id=thread_id).restore(context=context)
```

提案が保留中なら再表示します。結果が不明なら[元の操作を確認](../concepts/recovery.md#restore-the-operation)します。

[Python リファレンス](../api/python.md#create_mcp_server) · [登録テスト](../../test/mcp_read.py)
