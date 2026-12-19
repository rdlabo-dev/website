---
title: "会話"
sourceRevision: 8ca1c07f76b758e9cec2eb9088c1c03891d1abc50421d440738f6e1c0c167f68
---

[最初の空席確認](README.md)の後なら「6 人なら？」という質問が通じます。スレッドを一度作成し、各ターンで `await thread.run(question, context=shop)` を呼び出します。`thread.run_streamed` も同じオプションを受け取ります。各スレッドはターンを順に処理し、完了した質問と回答のペアだけを追記します。途中で依頼が修正されると、修正キューが受理を確認した内容が順番に質問に含まれ、未処理の修正はキューに残ります。[実行オプション](api.md)をご覧ください。

## 会話を続ける

ストアを一度紐付け、アプリの信頼できる所有者スコープを使います。

```python
async def reply(agent, store, owner, question, shop, thread_id=None):
    saved = agent.threads(store)
    thread = (saved.resume_thread(thread_id, scope=owner) if thread_id is not None
              else saved.start_thread(scope=owner))
    return thread.id, await thread.run(question, context=shop)
```

所有者には空でない固定文字列を使います。クライアント指定のスコープは受け入れないでください。同じツールで別のレコードを公開する場合はスコープを変え、ツール構成が変わる場合は新しいスレッドを開始します。保存する回答には保持ポリシーを設けます。履歴を独自に管理している場合は `agent.run(question, prior=pairs)` に質問と回答のペアを順に渡せます。

## アクションを再開する

保存済みスレッドでは、[ジャーナル](confirmation.md)の保留中のプレビューを表示し、返された `interrupt_id` にユーザーの判断を紐付けます。

```python
async def decide(thread, pending, approved, journal, shop):
    return await thread.resume(pending.interrupt_id, approved=approved,
                               journal=journal, context=shop)
```

承認には引き続きホストの `approve` コールバックで対象レコードと現在の権限を検証する必要があります。プレビューが変わったら改めて判断を求めます。応答が失われた場合は `recover` を使います。保留中の変更を承認することはできません。

## 再起動後に復旧する

`python -I examples/python/thread.py` で [SQLite の例を実行](../../examples/python/thread.py)します。接続が切れた後にデータベースを開き直し、完了したターンを使って追加の質問に答えます。

会話の永続化には `agent.threads(store)` を使います。ホストはターン中に排他ロックを保持する非同期コンテキストマネージャー `store(scope, thread_id)` を提供します。これは非同期の `load()` と `save(snapshot)` を持つオブジェクトを返します。読み込み時には保存済みの辞書、新規の会話では `None` が返ります。以降の処理が中断されても各保存は独立してコミットしてください。信頼できる所有者スコープを使い、操作ジャーナルはこのストアと別に管理します。

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

`agent.start_thread(scope=owner)` で開始します。スレッド ID を保持し、処理を始める前にサーバーで生成した一意の `run_id` を `thread.run` に渡します。復旧時には保存済みの質問と完了済み履歴から読み取りを再開します。現在の権限と元の予算を再度渡します。永続化する予算には空でない固定の `budget.scope` が必要です。復旧と破棄には同じアカウントスコープを使い、残高は信頼できるストレージに保存します。承認中に予算上限で停止しても保留中の判断は残ります。スレッドは修正を保存してからキューに受理を通知します。推論を繰り返すと料金が発生する場合があります。アクションにはバージョン付きエージェントを使い、どちらの呼び出しにも元の `operation` と `journal` を渡します。実行権取得済みの操作は照合を経て再開します。結果が不明なときに新しい操作を作って回避してはいけません。保留中の依頼を止めるには[破棄](confirmation.md#cancel-before-dispatch)します。チェックポイントを使うターンに `output` は指定できません。型付きターンにはローカルスレッドを使います。
