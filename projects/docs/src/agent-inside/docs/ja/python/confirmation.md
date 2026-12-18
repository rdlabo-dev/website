---
title: "アクションの一時停止と再開"
sourceRevision: b28139d89ec13e230e14b741910a9c766ae0ff503ba46ae63a5893b30c21b39c
---

2 人の予約を 3 人に変更する例です。保存する前に、料金が 11,500 円から 15,500 円に変わることを示します。承認中に料金が変わったら、改めて承認を求めます。予約サービスでは、呼び出し元の権限とバージョンを同一トランザクション内で確認してください。

## アクションを定義する

書き込みは `actions` に登録します。永続化と冪等性の確保はアプリが担います。[バージョン管理のないアクション](api.md#agent)の場合は、`approve(name, args)` がリテラルの `True` を返したときだけ実行が許可されます。

`contract_version` を設定すると、このエージェントの全アクションが利用者の承認したプレビューに紐付きます。このモードでは、`approve(pending)` がプレビュー全体を受け取ります。各アクションはランタイムからキーワード専用引数 `expected_version` を受け取ります。モデルが指定するのは業務上の引数だけです。

`reservations` と `journal` を認証済みの呼び出し元に紐付けます。非同期ハンドラー内では、書き込みとジャーナルに同じ `operation_id` を使います。

```python
from agent_inside import Agent

async def change_booking(model, question, reservations, operation_id, journal, approve):
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, actions=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## 操作を再開する

同じ質問、ID、ジャーナルで再実行すると、処理を再開できます。予算を指定する場合は、アカウントと課金ポリシーを識別できる固定の空でない文字列を `scope` に設定します。スコープを変更、削除、追加すると、既存の操作を承認・照合できなくなります。

- アクションが[プレビュー](tools.md#preview-a-change)を宣言している場合、どちらの経路でもその関数を使います。それ以外の場合、`journal.preview(name, args)` が現在のリビジョン、概要、変更内容を読み取ります。
- `approve(pending)` は、その記録と完全に一致する内容に同意があることを確認します。判断を保留する場合は `False` を返します。承認する場合、`approved` に記録を格納し、最新の `authorized`、`valid`、`revision` と共に返します。プレビューが変わった場合は改めて同意が必要です。
- `journal.pending(record)` は保留したリクエストを保存するか、同じ保留中の記録があることを確認します。成功時はリテラルの `True` を返します。`None` を含む他の値では、`thread_conflict` で実行が停止します。取得済みの実行権を上書きしてはいけません。プレビューが変わったら、同じ操作の保留中の記録が読み込み時と一致することを確認し、その記録だけをアトミックに置き換えます。
- `journal.claim(record)` は権限と期限を再確認し、操作の実行権をアトミックに取得します。取得した記録は `claimed` に格納し、同じ情報と共に返します。実行権の取得に失敗したら `False` を返します。
- コミット時に権限を再確認します。更新と同時に処理結果を保存します。成功時には文字列を、条件付き更新が失敗した場合は `{"status": "version_conflict"}` を返します。競合が確認された場合は新しい操作を開始します。応答が失われた場合、`journal.load()` は保存済みの実行権の記録を返す必要があります。これにより `journal.reconcile(call)` が再度書き込むことなく処理結果を検索できます。

[復旧例](examples.md#inspect-a-recovery)では、応答が失われたときの照合処理を確認できます。バージョン付きの書き込みについては[SQLite の予約テスト](../../sdk/python/tests/test_agent.py)を参照してください。[バージョン管理のないジャーナル](../../runtime/README.md#resume-a-pending-approval)は別の `claim` コールバックを使い、成功時に `True` を返します。

## 実行前にキャンセルする

チェックポイントを保存したリクエストでは、認証済みのアプリのルートから `await thread.discard(run_id, context=shop, operation=key, journal=journal)` を呼び出します。会話の所有者は、実行権限を失った後やアクションの仕様が変わった後でも、その保留中のリクエストを取り下げられます。初回の保留記録を保存した後に応答が届かなかった場合も同様です。スレッドはジャーナルへの書き込み前に照合キーを保存します。このキーで実行は許可されません。

単独のチャットや MCP 操作では、現在の権限と仕様に基づくチェックが引き続き適用されます。単独のチャットや MCP 操作の場合は、ホストが保持する記録をそのまま `await agent.cancel_pending(record, context=shop, operation=key, journal=journal)` に渡します。予算を使っている場合は、元の `budget` も `discard` に渡してください。どちらの場合も、`journal.cancel(expected, replacement)` で保留中の記録全体を比較し、完全に一致した場合だけキャンセル済みの記録に置き換えて保存します。比較と保存はアトミックに実行し、成功時にはリテラルの `True` を返します。同じトランザクション内で所有者も再確認してください。

ジャーナルに記録が作成される前にスレッドが停止すると、`discard` は `journal.cancel(None, replacement)` を呼び出します。同じトランザクション内で所有者を確認し、操作 ID がまだ使われていない場合だけキャンセルの記録を挿入します。保留中の記録や取得済みの実行権があれば、そちらを優先してください。

ジャーナルにキャンセルを保存できてもスレッドの保存に失敗した場合は、同じ ID で `discard` を再試行します。キャンセル記録が一致すれば、ジャーナルに再度書き込まずにチェックポイントの削除を完了できます。

再試行時に `cancelled` を返せるよう、キャンセル済みの記録は元の ID で保持します。古くなった判断や実行権を取得済みの操作は、この方法ではキャンセルできません。実行権を取得済みの操作は、新たな操作を始める前に照合してください。ストリームを閉じたり、MCP の承認の再確認を断ったりしても、既存の業務操作はキャンセルされません。
