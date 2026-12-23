---
title: "Python クイックスタート"
sourceRevision: ecb61c360ac6310c377f5416f1cdaaab53889c655244348449a889decafd6b79
---

一度定義したツールは、直接呼び出すことも、チャットエージェントや MCP サーバーを介して呼び出すこともできます。どの経路でも同じ権限チェックと承認ルールが適用されます。

## 1. ツールを作成する

`@tool()` を付けると、エージェントや MCP クライアントから Python 関数を使えるようになります。SDK は引数と戻り値の型注釈を使って、渡された値と処理結果を検証します。

ここでは 1 人あたり `$50` のレストランを例にします。モデルや API キーを使わずに、メモリ上にある予約の人数を 2 人から 4 人に変更します。

```sh
python -m pip install agent-inside
```

<!-- quickstart python -->

```python
from agent_inside import tool

booking = {"guests": 2}

def total(guests: int) -> int:
    return guests * 50

@tool(
    id="booking.update",
)
def update_booking(guests: int) -> str:
    """Change the number of guests on my booking."""
    booking["guests"] = guests
    return f"${total(guests)}"

result = update_booking(4)
print(result)  # $200
```

`update_booking` を呼び出すと予約がすぐに更新され、`$200` が返ります。次の 2 ステップで権限チェックと料金を確認する手順を追加します。

## 2. `enabled` でアクセスを制御する

`enabled` でツールを実行できる人を制限します。アプリはツールの呼び出し時に、ログイン済みユーザーの ID や権限を `context` に含めて渡せます。SDK はそのコンテキストで `enabled` を呼び出します。

```diff
  @tool(
      id="booking.update",
+     enabled=lambda guest: guest.can_change,
  )
- def update_booking(guests: int) -> str:
+ def update_booking(guests: int, *, context) -> str:
```

呼び出しを許可する場合は `True`、拒否する場合は `False` を返します。ここではアプリが利用者の権限を確認し、結果を `context.can_change` に保存済みです。

```diff
- result = update_booking(4)
+ result = update_booking(4, context=context)
```

`can_change` が `False` の場合、直接呼び出すと予約を変更する前に `PermissionError: Access denied` が発生します。

## 3. 変更をプレビューする

予約を変更する権限があっても、先に料金を確認したい場合があります。更新前に処理を一時停止して承認を待つように、`preview` を追加します。

```diff
+ def preview(guests, *, context):
+     return {
+         "revision": str(booking["guests"]),
+         "summary": "Change my booking?",
+         "changes": {"guests": guests, "total": total(guests)},
+     }

  @tool(
      id="booking.update",
      enabled=lambda guest: guest.can_change,
+     preview=preview,
  )
```

利用者が確認できるように、短い概要（`summary`）と変更案（`changes`）を返します。SDK は非公開の `revision` を使って予約の変更を検出します。ここで変更できるのは人数だけです。以下の各例は元の 2 人分の予約から始めます。

| | 現在 | 変更案 |
| --- | ---: | ---: |
| 人数 | 2 | 4 |
| 合計 | $100 | $200 |

実際の予約では、提案に影響するすべての条件をリビジョンに含めます。[保存時に再確認](approval.md#define-an-action)し、書き込みはアクション ID ごとに最大 1 回とします。

## 4. ツールを直接呼び出す

フォームから `update_booking` に人数を直接渡せます。`preview` を有効にすると、SDK は[この利用者に範囲を限定した `storage`](approval.md#thread-storage) に提案を保存し、利用者の判断を待ちます。

```python
result = await update_booking(4, context=context, storage=storage)
```

`result.status` が `pending` の間、予約はまだ 2 人のままです。`result.summary`、`result.changes`、警告があればその内容、有効期限を表示します。利用者が承認を選んだら、表示中の提案の `action_id` を同じ関数に返します。

```python
result = await update_booking(
    action_id=result.action_id, action="approve", context=context, storage=storage
)
```

利用者が拒否した場合は `reject` を使います。`result.status` が再び `pending` になった場合は、新しい提案を表示し、新しい `action_id` で改めて判断を待ちます。更新が確定したと判断できるのは `executed` の場合だけです。

## 5. チャットでツールを使う

メッセージから[チャットモデル](agent.md)が人数を提案できるよう、`update_booking` を `tools` に登録します。`context` と `storage` は引き続きアプリが渡します。保存した提案を開き直すときは同じ `version` を使います。

```python
from agent_inside import Agent

agent = Agent(model, tools=[update_booking], version="booking-v1")
result = await agent.run("Change my booking to four.", context=context, storage=storage)
```

[Playground で試してみましょう](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py)。`$200` の提案で「Approve」を選びます。SDK が提案を再確認する直前に、デモでは料金が `$220` に上がります。

ツールも引数も変わっていません。ただし、利用者が承認したのは `$200` なので、新しい料金には改めて承認が必要です。利用者が「Approve $220」を選ぶまで、「Writes」は 0 のままです。

## 6. MCP でツールを公開する

クライアントから予約変更を依頼できるよう、同じツールを [MCP サーバー](mcp.md#approve-a-change-in-the-host)に登録します。人数はクライアントが渡し、承認は引き続きアプリで管理します。

```python
from agent_inside.mcp import create_mcp_server

server = create_mcp_server(
    "restaurant", version="booking-v1", tools=[update_booking],
    storage=storage_for, approve=confirm_booking_change,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

コールバックはアプリが用意します。`authenticated_guest` が呼び出し元を識別し、`storage_for` がその呼び出し元のストレージを選び、`confirm_booking_change` が利用者に承認または拒否を求めます。

[ツールのオプション](tools.md) · [承認とストレージ](approval.md) · [対応する実行環境](../README.md#runtime-support)
