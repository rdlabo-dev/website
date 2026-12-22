---
title: "承認の実装 · Python"
sourceRevision: 9c649b7b10a19c6bd7d512fb58450538c4fc9fa0d5f643a979cdd1d4fba000be
---

アクションはチャットとフォームのどちらからでも始められます。どちらの場合も、アプリが何かを保存する前に利用者が提案を確認できます。

## アクションを定義する

ここでは `context` が認証済みの予約サービスです。`quote(4)` は保存せずに変更内容を計算します。`revision` は非公開にし、利用者には概要と変更内容を表示します。

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```python
from typing import Literal, TypedDict
from agent_inside import tool

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: int, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: int, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

コミット時に `change` はアクセス権と承認済みリビジョンを確認し、アクション ID ごとに保存を最大 1 回に制限します。これらをアトミックに行います。復旧時に `receipt` は一致する処理記録を返します。書き込みが今後もコミットされない場合は `not_executed`、結果が不明な場合は `unknown` を返します。

## 質問から変更の確定まで

モデルは `preview_in_chat` で見積もりを依頼できます。変更を確認する本人だけに提案を表示する場合は `preview` を使います。スレッドごとに排他ロックをかけられる永続ストレージを使います。`load` と `save` を持つ行を返す非同期コンテキストマネージャーを用意します。各保存処理は呼び出し元に戻る前にコミットしてください。

見積もりを表示します。利用者の次のメッセージを `guest_message` として渡し、提案が返ったら確認画面に表示します。認可済みセッションにスレッド ID を保存し、開き直すときに最新のコンテキストを取得します。

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What if I changed my booking to four?", context=context)
# Only on the guest’s next message, after displaying the quote
offer = await thread.run(guest_message, context=context)

reopened = agent.thread(id=thread.id)
result = await reopened.restore(context=context)

if result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await reopened.resume(action_id=result.action_id, approved=approved, context=context)
if result.action_status == "completed":
    context.receipt(result.action_id)
```

判断を画面に表示されたアクション ID に結び付けます。条件が変わったら新しいプレビューを表示し、改めて判断を待ちます。応答が失われた場合は再試行を提案する前に元のスレッドを復元します。

Python のアクションでは、`action_id` は `context` や `revision` と同じくホストが渡すキーワード専用引数です。別の業務フィールドにはツール上で異なる名前を付け、既存の関数に対応付けてください。

## 既存のフォームで変更案を作成する

利用者はプレビューを依頼する前に提案された値を編集できます。ツールを持たないモデルがフォームを埋め、別のモデルなしのエージェントが編集後のアクションを提案します。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。それ以外は変換を伴わないフォーム用スキーマを使い、提案時に一度だけ変換します。

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if draft.output is not None:
        form.fill(draft.output.model_dump())

# On Review, with the edited form values
actions = Agent(tools=booking_tools, storage=storage, version="booking-v1")

async def review(form, context):
    return await actions.run({"name": "update", "args": form.values()}, context=context)
```

`await fill_draft(model, form)` を呼んでフォームに値を入力し、**確認**時に `offer = await review(form, context)` を呼びます。返されたスレッドを開き直すと、提案を再開または復元できます。プレビュー全体を表示して明示的な判断を待ちます。

## 提案を編集して画面を更新する

提案を破棄して編集内容を確認するには、まず表示中のアクション ID を指定して拒否します。チャットでメッセージを送るだけでは提案は保留のままです。操作ごとに最新のコンテキストを使ってください。SDK は処理の開始時に編集済みの引数を取得します。さらに編集する前にコルーチンの完了を待つか、実行をスケジュールします。

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## 操作の通知をチャットと分ける

ターンには `finish_reason`、書き込みには `action_status` を使います。レコードの再読み込みに失敗した場合は読み取りだけを再試行してください。

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## 関連情報

[保存とコミットの保証](../concepts/approval.md#what-the-host-guarantees) · [復旧](../concepts/recovery.md)

[料金計算](../../test/booking.py) · [SQLite ストレージ](../../test/worker.py) · [フォームの承認](../../test/direct.py) · [再起動テスト](../../test/journey.py)
