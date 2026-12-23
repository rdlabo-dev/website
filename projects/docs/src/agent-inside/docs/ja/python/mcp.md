---
title: "MCP サーバー · Python"
sourceRevision: 0f1f4b6553ce941b23c4f982cb2e82a69945294604e9d17d64b074bb1551df03
---

公開検索を提供するローカルサーバーを起動します。MCP クライアントが独自のループを実行するため、モデルや API キーは不要です。

```sh
python -m pip install "agent-inside[mcp]" uvicorn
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

低レベル SDK の `Server` を渡します。非公開のツールでは `context=resolve_guest` を指定します。ローカルトランスポートではコンテキストのコールバックにリクエストが渡らない場合があります。登録時に一覧取得と呼び出しのハンドラーを設定します。すでにツールを処理しているサーバーは登録できません。アクションでは呼び出し元に範囲を限定したストレージファクトリーと `approve` を渡し、サーバーバージョンには契約バージョンを使います。

`x-mcp-header` パラメーターがある場合は `Server.get_tool_input_schema` を未設定にして、SDK が呼び出し元から見えるツールの中からスキーマを検索できるようにします。

## ホストで変更を承認する

MCP と復旧では同じ[予約ツール](approval.md#define-an-action)、範囲を限定したストレージ、バージョンを使います。確認 UI では認証済みユーザーの判断を待つ前に、ツール ID、バージョン、スレッド ID、表示したアクション ID を記録します。`storage_for(context)` は認証済みの所有者とリソースに範囲を限定したアプリのアダプターです。

```python
async def approve(*, offer, context):
    return await confirm_in_app(context, offer.thread_id, offer.action_id, offer)

options = dict(tools=booking_tools, version="booking-v1")
app = create_mcp_server(
    "venue",
    **options,
    storage=storage_for,
    approve=approve,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

公開しているすべての変更を即時実行できるサーバーでは、登録時に `preview=False` を設定し、`approve` を省略します。書き込みを追跡するため、範囲を限定したストレージファクトリーは残します。クライアントはツールの引数でこのオプションを設定できません。

承認中に条件が変わると、MCP はアプリで新しい条件を確認するよう利用者に求めます。元の判断で新しい提案を承認することはできません。SDK が承認コールバックを呼び出すのはリクエストごとに 1 回だけです。以下のように保存済みのスレッドを開き直し、最新の提案を表示して、新しいアクション ID で[改めて判断を求めます](approval.md)。`tools/call` を繰り返さないでください。

### 失われた応答を復旧する

MCP サーバーのストレージは認証済みの所有者とリソースに範囲を限定し、復旧にも同じ範囲を使います。切断後は `tools/call` を繰り返さず、同じ設定と所有者の最新のコンテキストで保存済みのスレッドを開き直します。

```python
access = dict(context=context, storage=storage_for(context), version=options["version"])
result = await update.restore(thread_id, **access)
```

提案が承認待ちなら再表示します。明示的な承認を得たら `await update(approve=result.action_id, **access)` を使います。結果が不確かな場合は[元の操作を確認](../guides/recovery.md#restore-the-operation)します。

[Python リファレンス](../reference/python.md#create_mcp_server) · [登録テスト](../../test/mcp_read.py)
