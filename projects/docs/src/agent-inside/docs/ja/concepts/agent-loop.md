---
title: "Agent Harness"
sourceRevision: "2f77832549197153307608fdee2ecdb8b93d5bfde17041cb6fc56cb3c38e7410"
---

「4 人だといくらですか？」と「予約を 4 人に変更して」は、どちらも `{ "guests": 4 }` という入力になり、スキーマの検証を通ります。変更を求めているのは後者だけです。

## モデルを選ぶ

まずはモデルを 1 つ使います。依頼の難易度に幅がある場合はモデルを 3 段階に分け、必要に応じて軽量なルーターを指定します。ルーターが今回の質問を受け取るのは 1 回だけです。選ばれたモデルは、使用を許可されたツールと会話の内容を使って回答します。[TypeScript](../typescript/agent.md#route-questions-by-difficulty) と [Python](../python/agent.md#route-questions-by-difficulty) の例を参照してください。

## ツール呼び出しを検証する

料金の質問には、予約を変更せずに合計金額を計算する照会ツールを用意します。SDK はツールを利用できるか確認し、引数を検証します。無効な提案をモデルに差し戻して修正させることもできます。ただし、人数が入力規則に合っていても、依頼された人数とは限りません。変更内容が規則を満たしていても、操作自体が間違っていることがあります。

「今の窓際の席をそのまま使える場合だけ、予約を 4 人に変更して」と頼まれたら、SDK は、4 人でも同じ席を確保できるか確認するようモデルに求めます。確認できなければ、モデルは理由を説明し、変更の提案を見送るべきです。予約サービスでも保存前に同じ条件を再確認してください。

## ユーザーに承認を求める

「予約を 4 人に変更して」と頼まれたら、対象の予約、人数、新しい料金を表示します。承認が必要な場合、ハーネスは提案を保存してユーザーの判断を待ちます。

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

ユーザーが提案を読んでいる間に合計が 200 ドルから 220 ドルに上がると、人数が同じでもハーネスは改めて承認を求めます。承認された変更を確定する際、モデルを再び呼び出す必要はありません。

## 結果を確認する

見積もりは「合計は 200 ドルです」と答える根拠にはなりますが、予約が変更されたことまでは証明できません。業務サービスは確定時に予約の所有者、権限、空き状況を再確認します。変更が完了したことを示すには、[サービスの処理記録](../reference/errors.md#when-the-outcome-is-unknown)を表示します。

[ベンチマーク](benchmarks.md)ではタスクの成功率、所要時間、トークン使用量を測定します。
