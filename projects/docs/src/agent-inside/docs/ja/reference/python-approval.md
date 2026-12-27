---
title: "Python 承認 API"
sourceRevision: "3cfd00bde427cc46fb7b35dcc25794f49de44140d6e5eaa18e324d30bb47b412"
---

## プレビューのフィールド

プレビューから次のフィールドを返します。シリアライズした提案は 16 KiB に収めます。

| フィールド | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `revision` | string | はい | — | 重要な条件をすべて反映した非公開バージョン。空白以外の文字を含め、コミット時に再確認します。 |
| `summary` | string | はい | — | 変更案の説明。空白以外の文字を含めます。 |
| `changes` | オブジェクト | はい | — | 影響を示す空でない公開フィールド。 |
| `warnings` | 文字列のリスト | いいえ | なし | 判断を求める前に警告をすべて表示します。 |

### ユーザーに変更を表示する

`context.quote(4)` は変更を保存せずに試算します。`revision` は非公開にし、概要、変更、警告をユーザーに表示します。ここで `total` はドル単位です。[プレビューの全フィールド](#preview-fields)を参照してください。

```json
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

### コミット時に承認条件を確認する

`update_booking` を定義すると SDK が `update_booking.restore()` を追加し、保存済みの提案や処理記録を読み取れるようになります。ツール ID `booking.update` は固定し、保存済みスレッドを開き直す際も登録名を維持します。提案ごとに固有の `action_id` が付き、承認済みの `revision` が含まれます。

`revision` または `action_id` に既定値がない場合、`preview=False` では実行前に `TypeError` が発生します。
エージェントと MCP のアクションでは、`revision` と `action_id` を両方宣言するか、両方省略します。これらと `context` は使う場合にキーワード専用引数として宣言します。業務データに `action_id` というフィールドがある場合は、別名のツール引数に対応付けます。

コミット時に `context.change` はアクセス権、人数、承認済みリビジョンを確認し、アクション ID ごとに最大 1 回だけ保存します。すべてアトミックに行います。リビジョンが変わり、何も書き込んでいないと確認できればハンドラーは `VersionConflictError` を送出できます。SDK は呼び出し元に `not_executed` を返します。

初回リクエスト、判断、復元で同じ契約バージョンを使います。直接呼び出しの既定値はツール ID です。

## 判断と復旧のオプション

Python の引数名で JSON 値をそのまま渡します。入れ子の Pydantic モデルには元の辞書を渡し、各プレビューで同じ入力を 1 回だけ検証します。検証エイリアスには一意の文字列を使います。ラッパーは `action`、`action_id`、`storage`、`version`、`preview`、`approval_timeout_ms` をホスト用に予約しています。通信時の名前が重なる場合はフィールドにエイリアスを設定します。

関数やフォームでは[直接呼び出しのオプション](python-tools.md#direct-call-options)、チャットでは[判断の引数](python-agent.md#approve-or-reject-a-proposal)と[結果のフィールド](python-agent.md#result)、MCP では[ホストでの承認](../examples/python-mcp.md#approve-changes-in-the-host)を参照してください。

## 承認の有効期間を設定する

提案の有効期間は既定で 15 分です。5 分にするには `approval_timeout_ms=5 * 60 * 1000` を `context` と一緒に `update_booking`、`agent.run`、またはホストの `handle` オプションに渡します。ミリ秒単位の正の整数を指定します。
有効期間は提案の作成時に設定します。判断時には変更できません。
提案を発行した時点から計測します。復元しても期限は変わりません。条件変更後の提案には同じ長さの新しい有効期間が設定され、再度判断が必要になります。次のリクエストでは再指定しない限り既定値に戻ります。

## フォームを編集する

[フォームのハンドラー](../python/approval.md#request-approval-in-a-form)から始めます。

[承認待ちの提案を置き換える](../python/approval.md#let-users-edit-a-proposal)

### 既存のフォームから提案を作る

ここで `form` はアプリの予約フォームです。利用者はプレビューを依頼する前に提案された値を編集できます。ツールを持たないモデルがフォームに値を入力し、フォームが編集後の値で関数を直接呼び出します。

入力スキーマを再利用するのは検証で編集可能な値が変わらない場合だけです。それ以外は単純なフォーム用スキーマを使い、提案作成時に 1 回だけ値を変換します。

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form, storage):
    draft = await Agent(model).run(
        "Add two more guests", storage=storage, ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form, storage)
```

## 関連情報

- [保存とコミットの保証](../python/approval.md#save-changes-in-a-booking-service)
- [復旧](../python/approval.md#recover-when-no-response-arrives-after-approval)

- [料金計算](../../test/booking.py)
- [SQLite ストレージ](../../examples/storage/sqlite_store.py)
- [フォームの承認](../../test/direct.py)
- [再起動テスト](../../test/journey.py)
