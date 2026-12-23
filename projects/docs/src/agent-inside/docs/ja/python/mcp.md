---
title: "MCP サーバー · Python"
sourceRevision: c67c855c7880966cccd7943549e6b66df447d2fd0205f06b3ff248cc661792bc
---

公開検索を提供するローカルサーバーを起動します。MCP クライアントが独自のループを実行するため、モデルや API キーは不要です。

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `name` | string | はい | — | サーバー名。 |
| `version` | string | はい | — | サーバーバージョン。 |
| `tools` | ツールのシーケンス | はい | — | すべてのツールに `enabled` を設定します。 |
| `logger` | [ロガー](../guides/context.md#observing-calls) | いいえ | なし | 呼び出しとターンを記録します。 |
| `storage` | 関数 | アクション | なし | 現在のコンテキストを[スレッドのストレージ](approval.md#thread-storage)に対応付けます。 |
| `preview` | Boolean | いいえ | `True` | 承認に関するホストのポリシー。 |
| `approve` | 関数 | プレビュー付きのアクション | なし | `offer` と `context` をキーワード引数で受け取ります。真偽値を直接または非同期で返します。即時書き込みでは省略します。 |
| `allowed_hosts` | 文字列のリスト | OAuth を使わない場合 | OAuth リソースのホストとポート | 信頼できる Host ヘッダーを許可します。 |
| `context` | 関数 | 非公開のツール | なし | リクエストから呼び出し元のコンテキストを取得します。非同期でも構いません。 |
| `auth` | AuthSettings | トークン検証器を使う場合 | なし | [OAuth 設定](../guides/authorization.md#python)。 |
| `token_verifier` | TokenVerifier | 認証を使う場合 | なし | アクセストークンを検証します。 |

ファクトリーは ASGI アプリを返します。稼働中のホストを再利用するには、[そのサーバーにツールを登録します](#add-tools-to-an-existing-server)。

このコードを `restaurant.py` として保存します。MCP では `enabled` の明示的な設定が必要です。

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

`register_tools` に既存の `server` を渡し、続けて[ファクトリーの表](#create_mcp_server)にある `tools`、`context`、`storage`、`preview`、`approve`、`logger` をキーワード引数で指定します。戻り値は渡したサーバーです。トランスポートに接続する前に登録してください。認証、レート制限、オリジンの検証、リソース、プロンプトはホストが扱います。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

低レベル SDK の `Server` を渡します。非公開のツールでは `context=resolve_guest` を指定します。ローカルトランスポートではコンテキストのコールバックにリクエストが渡らない場合があります。登録時に一覧取得と呼び出しのハンドラーを設定します。すでにツールを処理しているサーバーは登録できません。アクションでは呼び出し元に範囲を限定したストレージファクトリーと `approve` を渡し、サーバーバージョンには契約バージョンを使います。

`x-mcp-header` パラメーターがある場合は `Server.get_tool_input_schema` を未設定にして、SDK が呼び出し元から見えるツールの中からスキーマを検索できるようにします。

## ホストで変更を承認する

自分のプロジェクトから[定義済みのアクション](approval.md#define-an-action)とアダプターをインポートします。ストレージファクトリーはリクエストごとに対象を認証済みの利用者と予約に限定します。確認 UI は、利用者に判断を求める前にツール ID、バージョン、スレッド ID、表示したアクション ID を記録します。真偽値を返すのは明示的な判断があった場合だけです。

```python
from agent_inside.mcp import create_mcp_server
from booking import update_booking
from mcp_ui import confirm_booking_change
from database import storage_for
from auth import authenticated_guest

version = "booking-v1"
app = create_mcp_server(
    "venue",
    tools=[update_booking],
    version=version,
    storage=storage_for,
    approve=confirm_booking_change,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

利用者の予約サービスはアプリの `authenticated_guest(request)` が提供します。SDK はキーワード引数 `offer` と `context` を渡して UI のコールバックを呼び出します。

公開しているすべての変更を即時実行できるサーバーでは、登録時に `preview=False` を設定し、`approve` を省略します。書き込みを追跡するため、範囲を限定したストレージファクトリーは残します。クライアントはツールの引数でこのオプションを設定できません。

承認中に条件が変わると、MCP はアプリで新しい条件を確認するよう利用者に求めます。元の判断で新しい提案を承認することはできません。SDK が承認コールバックを呼び出すのはリクエストごとに 1 回だけです。以下のように保存済みのスレッドを開き直し、最新の提案を表示して、新しいアクション ID で[改めて判断を求めます](approval.md)。`tools/call` を繰り返さないでください。

### 失われた応答を復旧する

[上でインポートした](#approve-a-change-in-the-host)アクションとストレージファクトリーを使います。MCP サーバーのストレージは認証済みの所有者とリソースに範囲を限定し、復旧にも同じ範囲を使います。切断後は `tools/call` を繰り返さず、同じ設定と所有者の最新のコンテキストで保存済みのスレッドを開き直します。

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

提案が承認待ちなら再表示します。明示的な承認を得たら `await update_booking(action_id=result.action_id, action="approve", **access)` を使います。結果が不確かな場合は[元の操作を確認](../guides/recovery.md#restore-the-operation)します。

[Python リファレンス](../reference/python.md#create_mcp_server) · [登録テスト](../../test/mcp_read.py)
