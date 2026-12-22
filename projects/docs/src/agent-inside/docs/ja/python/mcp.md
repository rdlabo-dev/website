---
title: "MCP サーバー · Python"
sourceRevision: 88382e200c09f56bfa30dfec94eeca79356fbf08f2ff71b2a7707e6d8dc75030
---

公開検索を提供するローカルサーバーを起動します。MCP クライアントが独自のループを実行するため、モデルや API キーは不要です。

```sh
python -m pip install "agent-inside[mcp]==0.3.0" uvicorn
```

## create_mcp_server

このコードを `restaurant.py` として保存します（Python 3.12 以降）。MCP では `enabled` を明示的に設定する必要があります。

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server("restaurant", version="1", tools=[tables],
                        allowed_hosts=["127.0.0.1:8000"])
```

```sh
python -m uvicorn restaurant:app --host 127.0.0.1 --port 8000
```

### クライアントから見える内容

別のターミナルから 6 人を指定して `tables` を呼び出します。`20:00` だけが返るはずです。

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Streamable HTTP クライアントで `http://127.0.0.1:8000/mcp` に接続してツールの一覧を取得します。この呼び出しに対して MCP 2026-07-28 は構造化コンテンツとして `["20:00"]` を返します。旧クライアントや上記のリクエストには `{"result":["20:00"]}` が返ります。

### ASGI

本番では実際のホストを使います。非公開ツールには `context` コールバックを渡します。

## 呼び出し元の間で権限を共有する

上記の `tool` と `create_mcp_server` を再利用します。チャットの呼び出しには設定済みのモデルを使うため、料金が発生することがあります。例の利用者には 19:00 の予約を読み取る権限があります。実際のアプリでは[認証済みのリクエスト](../guides/authorization.md)から利用者を特定し、サービス側でアクセス権を再確認します。

```python
from types import SimpleNamespace
from agent_inside import Agent

@tool(enabled=lambda guest: guest.can_view)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

tools = [booking]
guest = SimpleNamespace(can_view=True, time="19:00")
time = booking(context=guest)

async def ask(model, guest):
    return await Agent(model, tools=tools).run("When is my booking?", context=guest)

private_app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda request: request.state.guest)
```

モデルクライアントを開いた状態で `await ask(model, guest)` を呼び出します。MCP では認証ミドルウェアがリクエストごとに `request.state.guest` を設定する必要があります。

権限が拒否されると直接呼び出しは失敗し、チャットと MCP からはツールが見えなくなります。

## 既存のサーバーにツールを追加する

トランスポートを接続する前に登録します。認証、レート制限、オリジンの確認、リソース、プロンプトはホストが管理します。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

SDK の低レベルの `Server` を渡します。非公開ツールには `context=resolve_guest` を指定します。ローカルトランスポートではコンテキストのコールバックにリクエストが渡らないことがあります。登録時に一覧取得と呼び出しのハンドラーが設定されます。すでにツールを扱うサーバーは拒否されます。アクションには `storage` と `approve` を指定し、サーバーのバージョンには契約のバージョンを使います。

`x-mcp-header` パラメーターがある場合は `Server.get_tool_input_schema` を未設定にして、SDK が呼び出し元から見えるツールの中からスキーマを検索できるようにします。

## ホストで変更を承認する

MCP と復旧には同じ[予約ツール](approval.md#define-an-action)、ストレージ、バージョンを使います。確認画面では、認証済みユーザーの判断を待つ前にスレッド ID を記録してください。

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

提案が保留中なら再表示します。結果が不明なら[元の操作を確認](../guides/recovery.md#restore-the-operation)します。

[Python リファレンス](../reference/python.md#create_mcp_server) · [登録テスト](../../test/mcp_read.py)
