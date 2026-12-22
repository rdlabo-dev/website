---
title: "承認の実装 · Python"
sourceRevision: d23b216358d84be68cc1f5a8c126f3fb70b796cdd4b82da53fed55bcee9e4118
---

アクションはチャットとフォームのどちらからでも始められます。どちらの場合も、アプリが何かを保存する前に利用者が提案を確認できます。

## アクションを定義する

この予約で受け付ける人数は 1〜4 人です。ここでは `context` が認証済みの予約サービスです。`quote(4)` は変更を保存せずに試算します。`revision` は非公開にし、利用者には概要と変更内容を表示します。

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
from typing import Annotated, Literal, TypedDict
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: Guests, *, context, revision=None, action_id=None) -> Receipt:
    """Change the number of guests on my booking"""
    if revision is None and action_id is None:
        approval = context.approval
        revision, action_id = approval.revision, approval.action_id
    if not revision or not action_id:
        raise ValueError("Missing approval")
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

フォーム、チャット、MCP で同じツールを使います。直接保存する場合、認証済みのサービスは `context.approval` に承認済みの `revision` と、その送信に対する固定の `action_id` を設定します。どちらもアプリ自身の承認記録から読み取ってください。入力のハッシュから導出してはいけません。エージェントと MCP の呼び出しでは、管理された承認フローを通じて両方の値が渡されます。

`context`、`revision`、`action_id` はキーワード専用引数にします。業務データに `action_id` というフィールドがあれば、別名のツール引数に対応付けます。

コミット時に `change` はアクセス権、人数、承認済みのリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。これらはすべてアトミックに行う必要があります。復旧時には `receipt` が一致する処理記録を返します。今後も書き込みがコミットされることがない場合は `not_executed`、結果が不確かな場合は `unknown` を返します。

## スレッドのストレージ

エージェントと MCP のアクションにはスレッドの永続ストレージが必要です。[直接呼び出し](README.md#preview-and-save-on-one-endpoint)には不要です。ここで `db` はアプリのデータベースアダプターで、すでに認証済みの所有者と対象の予約に範囲が限定されています。この例のメソッドはスナップショットを JSON テキストとして保存します。

```python
import json
from contextlib import asynccontextmanager

@asynccontextmanager
async def storage(thread_id):
    class Row:
        async def load(self):
            data = await db.read_snapshot(thread_id)
            return None if data is None else json.loads(data)

        async def save(self, snapshot):
            await db.commit_snapshot(thread_id, json.dumps(snapshot))

    async with db.thread_lock(thread_id):
        yield Row()
```

SDK は `save` にスナップショットオブジェクトを渡します。`load` からはデコード済みのオブジェクトを返します。新規スレッドの場合は `None` を返します。すべてのワーカーにまたがる排他ロックをスレッドごとに保持します。アクションの実行前に保存する処理の引き受け記録も含め、各保存は呼び出し元に戻る前にコミットする必要があります。ロック期間全体を 1 つのトランザクションで囲むと、このコミットが遅れてしまいます。

## 質問から変更の確定まで

保存された契約を識別するために `version` を設定します。保存済みの操作の意味が変わるときは、この値を変更してください。

モデルは `preview_in_chat` で見積もりを依頼できます。変更を確認する本人だけに提案を表示する場合は `preview` を使います。

非同期関数の中で、開いているモデルクライアントと認可済みの予約コンテキストを使います。見積もりを表示し、次のメッセージを待ちます。予約は 2 人のままです。

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What would four guests cost?", context=context)
```

利用者が変更を求めたときだけ、そのメッセージを同じスレッドに渡します。`confirm_in_app` はアプリの UI です。毎回プレビュー全体を表示し、明示的な承認または拒否を待ちます。

```python
result = await thread.run("Change my booking to four.", context=context)
while result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await thread.resume(action_id=result.action_id, approved=approved, context=context)
```

料金が変わると、次のプレビューには新しいアクション ID が付きます。前の判断を再利用しないでください。変更が保存されたことを確認できるのは `result.action_status == "completed"` の場合だけです。

### 応答が失われた後にスレッドを開き直す

提案を表示する前に、認可済みのセッションに `thread.id` を保存します。切断後は利用者と予約を再確認し、最新のコンテキストを使います。再試行を検討する前に、保存済みのスレッドを復元します。

```python
reopened = agent.thread(id=saved_thread_id)
pending = await reopened.restore(context=context)
```

プレビューがまだ承認待ちの場合は、`reopened` と復元した結果で同じ判断ループを使います。`outcome_unknown` の場合は、別の変更を提案する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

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

[保存とコミットの保証](../guides/approval.md#what-the-host-guarantees) · [復旧](../guides/recovery.md)

[料金計算](../../test/booking.py) · [SQLite ストレージ](../../test/worker.py) · [フォームの承認](../../test/direct.py) · [再起動テスト](../../test/journey.py)
