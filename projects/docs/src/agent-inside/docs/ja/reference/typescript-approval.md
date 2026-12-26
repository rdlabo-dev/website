---
title: "TypeScript 承認 API"
sourceRevision: "132cf4d03102274956bd09901ac85bfdaac96381a95c1ed235c95ebf24572adc"
---

## プレビューのフィールド

プレビューから次のフィールドを返します。シリアライズした提案は 16 KiB に収めます。

| フィールド | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `revision` | string | はい | — | 重要な条件をすべて反映した非公開バージョン。空白以外の文字を含め、コミット時に再確認します。 |
| `summary` | string | はい | — | 変更案の説明。空白以外の文字を含めます。 |
| `changes` | オブジェクト | はい | — | 影響を示す空でない公開フィールド。 |
| `warnings` | 文字列のリスト | いいえ | なし | 判断を求める前に警告をすべて表示します。 |

公開される承認待ちの結果には `revision` は含まれません。[プレビューの結果例](../typescript/approval.md#preview-the-change)を参照してください。

### コミット時に承認条件を確認する

承認後、SDK は `actionId` と `revision` を `execute` コールバックに渡します。初回依頼、判断、復元で同じ契約バージョンを使います。直接呼び出しの既定値はツール ID です。

| 条件 | ステータス |
| --- | --- |
| 承認時にプレビューを再計算したところ条件が変わっていた | `pending` と新しい `actionId` |
| コミット直前に競合を検出し、書き込まずにサービスが `VersionConflictError` を送出した | `not_executed` |
| サービスが承認済みの変更を確認した | `executed` |
| ユーザーが拒否した | `rejected` |
| 書き込み結果を確認できない | `outcome_unknown` |

## 判断と復旧のプロパティ

関数やフォームでは[直接呼び出しのオプション](typescript-tools.md#properties-for-direct-calls)、チャットでは[判断の引数](typescript-agent.md#approve-or-reject-a-proposal)と[結果のフィールド](typescript-agent.md#result)、MCP では[ホストでの承認](../examples/typescript-mcp.md#approve-changes-in-the-host)を参照してください。

[診断](logging.md)するには、承認、拒否、`logger` を含めて直接呼び出すたびに `restore` を渡します。SDK は提案とともには保存しません。

## 承認の有効期間を設定する

`approvalTimeoutMs` は第 2 引数に設定します。`updateBooking` などのツールを直接呼ぶ場合も、`agent.run()` や `agent.handle()` を使う場合も同様です。

| 設定 | 動作 |
| --- | --- |
| 型 | 正の整数 |
| 単位 | ミリ秒 |
| 既定値 | `900000`（15 分） |
| 設定するタイミング | 提案作成時。判断時には変更できません。 |
| 起点 | SDK が提案を発行した時点 |
| 復元 | 元の期限を維持する |
| 再承認 | SDK が新しい提案を発行した時点から同じ長さの有効期間を設定する |
| 新しいリクエスト | 有効期間を再指定しない限り既定値を使う |

## モデルでフォームの値を提案する

予約フォームの入力を補助するには、ツールを登録せず `updateBooking` の入力スキーマを応答の型に使います。2 人の予約で「あと 2 人追加して」と頼むと `{ guests: 4 }` が得られます。この値をフォームに入力します。予約は変わりません。

チャットモデルとストレージを `model` と `storage` に、アプリの予約フォームを `form` に使います。検証で値を変換する場合は別のフォーム用スキーマを定義し、提案時に 1 回だけ変換します。

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two more guests', {
  storage, ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') {
  form.fill(draft.output)
}
```

ユーザーが各項目を確認・編集したら[フォームの値から提案を作ります](../typescript/approval.md#request-approval-in-a-form)。

## 関連情報

- [保存とコミットの保証](../typescript/approval.md#save-changes-in-a-booking-service)
- [復旧](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [料金計算](../../test/booking.ts)
- [SQLite ストレージ](../../examples/storage/sqlite.ts)
- [フォームの承認](../../test/direct.mjs)
- [アプリの操作フロー](../../test/app-journeys.mjs)
