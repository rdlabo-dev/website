---
title: "承認と復旧"
sourceRevision: 141c66126dc550d712b9e6d04d1ea0dd2951fe37e6a3bb4217d5f371b9d5fd55
---

[編集可能なフォーム](#draft-a-change-in-an-existing-form)と[チャットでの依頼](#from-a-question-to-a-confirmed-change)には、どちらも[アクセス範囲を限定したストレージと処理記録を保存するサービス](../concepts/approval.md#what-the-host-guarantees)が必要です。以下は非同期ハンドラーからの抜粋です。フォーム、認証済みコンテキスト、ストレージはアプリで用意します。

## 既存のフォームで変更案を作成する

ツールへのアクセス権を持たない下書き用のエージェントが、編集可能なフォームに値を入力します。利用者が値を編集したら、モデルを使わない別のエージェントが、編集後の値を承認用に提案します。アクションの入力スキーマは、検証でその値が変わらない場合にだけ再利用します。それ以外は変換を伴わないフォーム用スキーマを使い、変更を提案するときに一度だけ変換します。

```python
from agent_inside import Agent
from booking import booking_tools, update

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

`test` をモジュール検索パスに置きます。`await fill_draft(model, form)` を呼んでフォームに値を入力し、**確認**時に `offer = await review(form, context)` を呼びます。返されたスレッドを開き直すと、提案を再開または復元できます。プレビュー全体を表示して明示的な判断を待ちます。

[フォームの例](../../test/direct.py)を `npm test` で実行します。編集済みの提案を復元し、承認によって変更が一度だけ書き込まれることを確認します。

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

## 質問から変更の確定まで

確認だけに使う場合は `preview`、読み取り専用の見積もりをモデルに見せてよい場合は `preview_in_chat` を選びます。どちらも非公開の `revision` を返し、コミット時にサービスが検証します。

見積もりを表示し、利用者が実際に返した回答を `guest_message` として渡します。認可済みセッションにスレッド ID を保存し、開き直す際に `context` を再構築します。`model`、`storage`、確認画面はアプリが用意します。

`load` と `save` を持つ行を返す非同期コンテキストマネージャーを使います。保存処理は呼び出し元に戻る前に必ずコミットしてください。

[予約ツール](../../test/booking.py) · [SQLite ホスト](../../test/worker.py)。`test` を Python のモジュール検索パスに置いて実行してください。

```python
from agent_inside import Agent
from booking import booking, booking_tools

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

応答が失われた場合は、再試行前に[元のスレッドを復元](../concepts/recovery.md)します。条件が変わった場合は新しい提案を表示して改めて判断を待ちます。必ず提案と一緒に表示したアクション ID を使ってください。

Python のアクションでは、`action_id` は `context` や `revision` と同じくホストが渡すキーワード専用引数です。別の業務フィールドにはツール上で異なる名前を付け、既存の関数に対応付けてください。

## 操作の通知をチャットと分ける

ターンには `finish_reason`、書き込みには `action_status` を使います。成功を表示する前に[結果を確認](../concepts/recovery.md)します。レコードの再読み込みに失敗した場合は、読み取りだけを再試行してください。

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(booking(context=context))
```

応答が失われた後の復旧については[再起動テスト](../../test/journey.py)を参照してください。
