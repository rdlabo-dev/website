---
title: "会話"
sourceRevision: 575c8b660a941c9b3bdd66b1e56996a6e268e1dd8673978c69f3239afe46ac60
---

[最初の空席検索](README.md)の後なら、「6 人なら？」という質問も意味が通じます。スレッドを一度作成し、ターンごとに `await thread.run(question, context=shop)` を呼び出します。`thread.stream` でも同じオプションを使えます。各スレッドはターンを順に処理し、完了した質問と回答の組だけを履歴に追加します。利用者がターンの途中で依頼を訂正すると、ステアリングキューで処理済みとなった訂正が順に質問に反映されて保存されます。未処理の訂正はキューに残ります。[実行オプション](api.md)を参照してください。

## 会話を続ける

信頼できるストレージにスナップショットを保存し、認証済みのテナントとユーザーを使って検索します。呼び出し元が現在利用できるサービスは、リクエストごとに別途読み込みます。

```python
async def reply(agent, question, shop, owner, saved=None):
    thread = (agent.resume_thread(saved, scope=owner) if saved is not None
              else agent.start_thread(scope=owner))
    result = await thread.run(question, context=shop)
    return result, thread.snapshot()
```

所有者を表す固定の空でない文字列を使います。別のスコープではスナップショットから再開できません。クライアントから渡されたスナップショットやスコープは決して受け付けないでください。スナップショットにはスレッド ID、スコープ、会話記録が含まれます。サービスや承認権限は含まれません。複数のプロセスが同じ会話を処理できる場合は、読み込みから実行、保存までストレージをロックします。保存した回答の保持方針を定めてください。すでに履歴を管理している場合は、`agent.run(question, prior=pairs)` に質問と回答の組を順に渡せます。

## アクションを再開する

履歴はモデルにコンテキストを与えます。承認待ちの操作や結果が不明な書き込みには、[元の操作 ID とジャーナル](confirmation.md)も必要です。

## 再起動後に復旧する

`python -I examples/python/thread.py` で [SQLite の例を実行](../../examples/python/thread.py)します。接続が切れた後にデータベースを開き直し、完了したターンを使って追加の質問に答えます。

会話を永続化するには `Agent` に `storage=store` を渡します。ホストはターン全体にわたって排他ロックを保持する非同期コンテキストマネージャー `store(scope, thread_id)` を用意します。このマネージャーは非同期の `load()` と `save(snapshot)` を備えたオブジェクトを提供します。読み込み時には保存済みの辞書を、新しい会話なら `None` を返します。ターンの残りの処理が中断された場合も含め、保存は毎回独立してコミットする必要があります。信頼できる所有者のスコープと、このストアとは別の操作ジャーナルを使ってください。

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

`agent.start_thread(scope=owner)` で開始します。スレッド ID を保持し、処理を始める前にサーバーで生成した一意の `run_id` を `thread.run` に渡します。読み取りの復旧時には、保存済みの質問と完了済みの履歴からやり直します。現在のアクセス権と元の予算を再度指定してください。予算の永続化には固定の空でない `budget.scope` が必要です。復旧と破棄には同じアカウントのスコープが必要です。アカウント残高は信頼できるストレージで管理します。承認中に予算の上限で停止しても、保留中の判断は引き続き行えます。スレッドは訂正を保存してからキューに処理済みと通知します。推論を繰り返すと追加料金が発生する場合があります。

アクションにはバージョン管理されたエージェントを使い、両方の呼び出しで元の `operation` と `journal` を渡します。実行権を取得済みの操作は照合を通じて再開します。結果が不明なまま新しい操作を作成してはなりません。保留中のリクエストを止めるには [discard](confirmation.md#cancel-before-dispatch) を使います。チェックポイントを保存するターンでは `output` を指定できません。型付きのターンにはスナップショットで管理するスレッドを使ってください。
