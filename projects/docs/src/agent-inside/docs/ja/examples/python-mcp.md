---
title: "Python MCP クライアントとサーバー"
sourceRevision: "59c186044f13c276f8af4f5aebededf864cfe42a112eefa5584740f8e2343abf"
---

## ローカルサーバーを起動する

モデルや API キーを使わず、公開の空席照会をローカルで試します。

```sh
python -m pip install "agent-inside[mcp]"
```

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Check table availability tonight"""
    if guests < 1:
        raise ValueError("Specify at least one guest")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

```sh
python -m pip install uvicorn
```

```python
import uvicorn

uvicorn.run(app, host="127.0.0.1", port=8000)
```

## ツールを呼び出す

Streamable HTTP クライアントで `http://127.0.0.1:8000/mcp` に接続します。ツール一覧を取得し、`tables` に `{"guests": 4}` を渡して呼び出します。`19:00` と `20:00` が表示されるはずです。人数を 6 人に変えると `20:00` だけが残ります。

非公開のデータではリクエストごとに[アクセス権を確認](../python/tools.md#2-pass-app-data-through-context)します。

## 既存のサーバーにツールを追加する

トランスポートに接続する前に、既存の MCP SDK の `Server` インスタンスに公開の照会を登録します。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

登録するとツールの一覧取得と呼び出しのハンドラーが設定されます。すでにツールを処理しているサーバーには登録できません。

`x-mcp-header` パラメーターを使う場合は `Server.get_tool_input_schema` を未設定にします。SDK は呼び出し元に公開されているツールからスキーマを探します。

## リクエストを認証する

非公開サーバーでは [OAuth を設定して呼び出し元を検証](../python/authorization.md#protect-the-mcp-server-with-oauth)し、予約サービスで所有者を確認します。

## ホストで変更を承認する

[予約アクションを登録してユーザーの判断を受け取ります](../python/approval.md#request-approval-over-mcp)。提案を表示する前にサーバーバージョンとスレッド ID を保存してください。

### 受け取れなかった応答を復元する

サーバーと同じアクションとバージョンを使います。ストレージは認証済みのユーザーと予約に範囲を限定します。切断後は同じ設定と所有者の最新のコンテキストで保存済みのスレッドを開き直します。`tools/call` は再送しないでください。

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

承認待ちなら提案を再表示します。ユーザーが明示的に承認したら `await update_booking(action_id=result.action_id, action="approve", **access)` を呼び出します。結果が不明なら[元の操作を確認](../python/approval.md#recover-when-no-response-arrives-after-approval)します。

[MCP サーバーのオプションとアクセス規則](../reference/python-mcp.md)
