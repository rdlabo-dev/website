---
title: "Python プレビューと承認"
sourceRevision: 94955e8ba0c4c4eb0ec450285dd20cea874f889fc42f9789806e550512f7ecd5
---

SDK が承認待ちで一時停止し、提案を再確認するようにするにはスレッドを使います。フォームからはチャットや MCP に登録したアクションをそのまま呼び出せます。

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview=False` を設定します。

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

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=preview)
def update(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

ツール ID `booking.update` は固定です。スレッド内の提案にはそれぞれ固有の `action_id` が割り当てられ、承認済みの `revision` が含まれます。

`revision` または `action_id` に既定値がない場合、`preview=False` を指定すると実行前に `TypeError` が発生します。エージェントと MCP のアクションでは `context`、`revision`、`action_id` をキーワード専用引数として宣言します。業務フィールドに `action_id` がある場合は別名のツール引数に対応付けます。

コミット時に `change` はアクセス権、人数、承認済みのリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。これらはすべてアトミックに行う必要があります。

## スレッドのストレージ

承認には永続ストレージを使います。ここで `db` はアプリのデータベースアダプターで、すでに認証済みの所有者と対象の予約に範囲が限定されています。この例のメソッドはスナップショットを JSON テキストとして保存します。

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

保存された契約を識別するために `version` を設定します。保存済みの操作の意味が変わるときは、この値を変更してください。

## アクションを関数として呼び出す

Python の引数名を使い、JSON の値をそのまま渡します。入れ子の Pydantic モデルには元の辞書を渡し、各プレビューで同じ入力を 1 回ずつ検証するようにします。検証用のエイリアスには一意の文字列を使います。ラッパーでは `approve`、`reject`、`storage`、`version`、`preview`、`approval_timeout_ms` をホスト用のオプションとして予約しています。以前の引数 `hash` と `expected_version` も拒否します。通信で使う名前と重なる場合はフィールドにエイリアスを設定します。判断は最新の認証済みコンテキストと同じ利用者に範囲を限定したストレージを添えて、同じ関数に返します。

```python
result = await update(4, context=context, storage=storage)
while result.status == "pending":
    if await confirm_in_app(result):
        result = await update(approve=result.action_id, context=context, storage=storage)
    else:
        result = await update(reject=result.action_id, context=context, storage=storage)
```

料金が変わったら新しい条件を表示し、改めて判断を求めます。関数は既定でツール ID を契約バージョンとして使います。`version` を指定する場合、確認時、判断時、`update.restore` で同じ値を渡します。

## フォームから承認を求める

**確認**を押したときは編集した業務フィールドだけを渡します。利用者が明示的に選択した後、認証済みのホストで判断を伝えるオプションを組み立てます。リクエスト本文やモデルの出力をオプションとして転送してはいけません。アクション ID は提案を識別するもので、権限を付与するものではありません。

```python
offer = await update(form.values()["guests"], context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

認可済みのセッションにスレッド ID と表示したアクション ID を保存します。判断の処理には[上記の関数](#call-an-action-as-a-function)を使います。組み込みのチャットハンドラーはチャットのリクエストを受け付けます。フォームはモデルを使わずに専用のルートを利用できます。

### 承認の有効期間を設定する

提案の有効期間は既定で **15 分**です。5 分にするには `update`、`agent.run`、またはホストの `handle` のオプションで `context` と一緒に `approval_timeout_ms=5 * 60 * 1000` を渡します。ミリ秒単位の正の整数を指定します。有効期間は提案時に設定し、判断時には変更できません。起点は提案の発行時で、復元しても期限は変わりません。条件が変わると新しい提案にも同じ長さの有効期間が設定され、改めて判断が必要になります。次回の実行では、再度設定しない限り既定値に戻ります。

### 提案を編集する

提案を破棄して編集内容を確認するには、まず表示中のアクション ID を指定して拒否します。チャットでメッセージを送るだけでは提案は保留のままです。操作ごとに最新のコンテキストを使ってください。SDK は処理の開始時に編集済みの引数を取得します。さらに編集する前にコルーチンの完了を待つか、実行をスケジュールします。

```python
if offer.status == "pending":
    discarded = await update(reject=offer.action_id, context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update(form.values()["guests"], context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

拒否に失敗した場合や結果が不明な場合は処理を止め、元のスレッドを復元します。新しい提案を作成したら認可済みのセッションに保存したスレッド ID を置き換え、[改めて判断を求めます](#confirm-or-decline)。

<a id="from-a-question-to-a-confirmed-change"></a>

## チャットから承認を求める

「4 人だといくらですか？」に答えるため、アクションと一緒に[料金の照会](../../test/booking.py)を登録します。モデルは提案を作らずに料金を問い合わせられます。承認用のプレビューは判断する本人にだけ表示されます。

非同期関数の中で、接続済みのモデルクライアントと認可済みの予約コンテキストを使います。

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, version="booking-v1")
offer = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## MCP 経由で承認を求める

[認証済みのホストで判断を受け取ります](mcp.md#approve-a-change-in-the-host)。ツール、ストレージ、契約バージョンを再利用します。提案が変わった場合や応答が失われた場合にアプリで復元できるよう、利用者に尋ねる前にスレッド ID とアクション ID を保存します。

## 確定または拒否する

フォームの場合、以下の `agent.run` を `update` に置き換えます。チャットの場合、`confirm_in_app` はアプリの UI です。対象、変更内容、警告、有効期限を表示します。提案ごとに明示的な承認または拒否を待ち、リクエストごとに認証済みのコンテキストを再構築します。[復旧](../guides/recovery.md)に備えて、表示した `action_id` をスレッド ID とともに保持します。

```python
result = offer
while result.status == "pending":
    approved = await confirm_in_app(result)
    result = await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

料金が変わると次のプレビューには新しいアクション ID が付きます。前の判断を再利用しないでください。変更が保存されたことを確認できるのは `result.status == "executed"` の場合だけです。

## 書き込み結果が不明な場合に復旧する

切断後は利用者と予約を再確認し、最新のコンテキストを使います。フォームでは `update.restore`、チャットでは `agent.restore` を使います。再試行を検討する前に保存済みのスレッドを復元します。

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

プレビューがまだ承認待ちの場合は、復元した結果で同じ判断ループを使います。`outcome_unknown` の場合は、別の変更を提案する前に[元の処理記録を確認](../guides/recovery.md#verify-the-receipt)します。

## 操作の通知をチャットと分ける

成功と表示するのは `executed` の場合だけです。レコードの再読み込みに失敗した場合は読み取りだけを再試行してください。

```python
if result.status == "executed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## 既存のフォームで変更案を作成する

利用者はプレビューを依頼する前に提案された値を編集できます。ツールを持たないモデルがフォームに値を入力し、フォームが編集後の値で関数を直接呼び出します。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。それ以外は変換を伴わないフォーム用スキーマを使い、提案時に一度だけ変換します。

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if isinstance(draft.output, update.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## 関連情報

[保存とコミットの保証](../guides/approval.md#what-the-host-guarantees) · [復旧](../guides/recovery.md)

[料金計算](../../test/booking.py) · [SQLite ストレージ](../../test/worker.py) · [フォームの承認](../../test/direct.py) · [再起動テスト](../../test/journey.py)
