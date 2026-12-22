---
title: "変更のプレビュー、承認、復旧"
sourceRevision: 37cec7b7d1da604bf0c13593e5463ab33578e3c68cf1822a017158415aae8661
---

[編集可能なフォーム](#draft-a-change-in-an-existing-form)または[チャットでの依頼](#from-a-question-to-a-confirmed-change)から始めます。どちらも[アクセス範囲を限定したストレージと処理記録を保存するサービス](../concepts/approval.md#what-the-host-guarantees)が必要です。以下は非同期ハンドラーからの抜粋です。フォーム、認証済みコンテキスト、ストレージはアプリで用意します。

## 既存のフォームで変更案を作成する

2 人で予約した利用者が 2 席の追加を依頼します。表示中の人数をモデルに渡し、応答にはアクションの入力スキーマを再利用します。下書き用のエージェントにはツールがありません。別に用意するフォームハンドラーにはモデルがないため、編集内容の保存で再生成が起きることはありません。検証済みの 4 人という下書きをフォームに表示します。利用者は 3 人に修正し、**確認**を選びます。

入力スキーマを再利用できるのは、検証で編集可能な値が変わらない場合だけです。参加人数に主催者を足すなど、スキーマが入力を変換する場合は、下書き用に変換を伴わない別のフォームスキーマを使います。変換は編集後の入力を提案するときに一度だけ行います。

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

`test` をモジュール検索パスに置きます。`await fill_draft(model, form)` を呼んでフォームに値を入力し、**確認**時に `offer = await review(form, context)` を呼びます。名前を指定してアクションを実行すると新しいスレッドが始まります。返されたスレッド ID で開き直すと、提案を復元または再開できます。3 人分のプレビューと新しい料金を表示します。承認中にモデルは動作しません。そのプレビューに対して明示的な判断が下された後にだけ再開してください。

[フォームの例](../../test/direct.py)を `./check.sh` で実行します。提案を復元し、承認によって 3 人という変更が一度だけ書き込まれることを確認します。

## 提案を編集して画面を更新する

ストレージからの読み込み中もフォームを編集可能にしておけます。直接呼び出したアクションの引数は、SDK が呼び出しの処理を始めた時点で確定します。処理を続ける前に呼び出しの完了を待つか、コルーチンをスケジュールしてください。操作ごとに最新の認可済みコンテキストを使います。

利用者が現在の提案を破棄して編集することを明示的に選んだ場合は、まずその提案を拒否します。新しいチャットメッセージだけでは意図を特定できません。利用者が判断するまで元の提案は保留にします。

**破棄して編集内容を確認**では、元の提案 ID を使います。モデルのないスレッドは `resume` と `restore` に対応します。拒否が成功してから、エージェント経由で編集後の値を送信します。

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

まず見積もりを表示します。利用者が実際に返した回答を `guest_message` として渡します。本人に代わって同意を生成してはいけません。認可済みセッションにスレッド ID を保存します。再起動後に開き直すには、保存した ID と新しい `context` を使います。`model`、`storage`、確認画面はアプリが用意します。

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
