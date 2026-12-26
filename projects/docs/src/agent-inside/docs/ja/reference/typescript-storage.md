---
title: "TypeScript ストレージ API"
sourceRevision: "8ba042752b70e173344ba9071d1feadfa4cc306afdcdc99b58d546aa335518bb"
---

## `restore` の戻り値

保存したスレッド ID を第 1 引数として `agent.restore()` に渡します。第 2 引数には元の会話のスコープに合わせたストレージを指定します。ツールがユーザー情報を必要とするなら、現在の権限を含む `context` も渡します。契約バージョンと許可されたツール名は変えないでください。保存済みの提案や書き込みの実行権を取得した記録、処理記録のないチャットは[読み取りを追加して再開](../migration.md#add-reads-to-a-saved-chat)できます。新しい操作には新しいチャットを開始します。

`agent.restore()` はモデルやツールを呼ばずに保存済みのスレッドを読み取ります。

- `history` は保持したメッセージを順に格納します。各メッセージには `role`（`user` または `assistant`）と本文 `content` があります。
- `status` と他の[結果のフィールド](typescript-agent.md#result)は最後に保存したターンを表します。承認待ちの提案はメッセージとは別です。判断が終わるまで最後のメッセージは利用者の質問です。
- 提案が期限切れ、または応答が大きすぎて保持できなかった場合、`status` は `null` です。保持したメッセージは表示できます。

## ThreadStorage

[組み込みのストレージアダプター](typescript-storage-adapters.md)はスレッド全体のスナップショットを保存します。独自の実装でも同じ読み書きの契約に従います。

[SDK の型](../../sdk/typescript/core/src/types.ts)は 2 つの非同期メソッドを定義します。各ストレージインスタンスをリクエストの[認可範囲](../typescript/storage.md#how-storage-works)に紐付けます。SDK は両メソッドにスレッド ID をそのまま渡します。

### `load` と `save`

```ts
import type { ThreadStorage, Thread, Message } from '@agent-inside/core'
```

| メソッド | 戻り値 |
| --- | --- |
| `load(id: string)` | `Promise<Thread \| undefined>` |
| `save(id: string, thread: Thread, added: Message[])` | `Promise<boolean>` |

- `load` はコミット済みの[スレッド](#thread-fields)を 1 つ返します。存在しなければ `undefined` を返します。
- `save` ではバージョン確認とスレッドの書き込みをアトミックに行います。バージョン 0 では存在しないときだけ作成し、それ以外は保存済みバージョンとの一致を求めます。`version + 1` を保存し、コミット後に `true` を返します。
- バージョン競合時は何も書き込まず `false` を返します。ストレージ障害では例外を送出します。

## スレッドのフィールド

| フィールド | 保存する内容 |
| --- | --- |
| `state` | 内部構造に依存せずに扱う実行状態。文字列をそのまま保持します。 |
| `messages` | 現在のメッセージを原文のまま順に保持します。各メッセージには数値の `messageId`、`role`（`user` または `assistant`）、本文 `content` があります。ID はスレッド内で増加し、欠番を許します。 |
| `compression` | 任意のメモオブジェクト。対応する v1 形式は対象の最後のアシスタントの `messageId`、値が 1 の `version`、`summary`、`goals` のリストを含みます。各目標に `goal` 文字列と `constraints` のリストがあります。古い SDK が書いたバージョンなしのメモは `version` を除き同じです。保存した JSON オブジェクトのバージョンを解釈せずに返します。有効な JSON オブジェクトでない値は省き、メモがないときは以前のものを消去します。 |
| `version` | コミット済みの保存回数。保存時は書き込み前に期待するバージョンで、初期値は 0 です。 |

ランタイムはバージョンなしのメモを v1 として読みます。フィールド追加には新しい形式のバージョンが必要です。メモが不正、未知のフィールドを含む、または未対応のバージョンなら無視し、次回保存時に破棄します。保持メッセージ、承認待ちの提案、結果が不明な書き込みの実行権の記録、処理記録は復元できます。古い SDK のワーカーが新しいメモを破棄しうるため、形式変更時には更新を調整します。

スレッドの `version` は保存回数です。ツール契約を識別するエージェントの `version` とは独立しています。

[スレッドとメッセージを SQL で保存する](../examples/typescript-storage.md)
