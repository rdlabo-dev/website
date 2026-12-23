---
title: "1 つのツール、3 つの使い方"
sourceRevision: 9399149974888e76eeb860a720ce6ab7ee0d09ea06523b242fb566f31bdc8734
---

予約サービスはすでに営業時間、人数、既存の予約を考慮しています。チャットと MCP からも同じルールを使うにはどうすればよいでしょうか。

## 操作に名前を付ける

`tables` ツールは検索内容を説明し、人数を検証して、予約可能な時間を返します。4 人の場合、ハンドラーは TypeScript では `venue.findTables(4)`、Python では `venue.find_tables(4)` を呼び出します。どの席が空いているかは引き続きサービスが判断します。

## 誰が引数を渡すのか

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| 呼び出し元 | `guests` を渡すのは誰か | いつ検索を実行するか |
| --- | --- | --- |
| アプリ | コードがフォームから人数を渡します。 | コードが `tables` を呼び出したとき。 |
| アプリ内チャット | モデルが「4 人用の席はありますか？」から `4` を推測します。 | [Agent Harness](agent-loop.md) が呼び出し案を受け入れたとき。 |
| MCP | クライアントが `{"guests": 4}` を送信します。 | サーバーが許可されたツール呼び出しを受け取ったとき。 |

## 変更する場合は？

アプリで予約のアクションを一度定義すれば、フォーム、チャット、MCP で再利用できます。例では TypeScript で [`updateBooking`](../typescript/approval.md#define-an-action)、Python で [`update_booking`](../python/approval.md#define-an-action) と名付けています。プレビューのあるアクションは、関数として呼び出す場合も既定で承認を求めます。

[スレッドでの承認](../guides/approval.md)では、編集後の値を渡して関数を呼び出し、次に利用者の判断を渡して同じ関数を呼び出します。フォームにモデルは不要です。

## アプリが引き続き担うこと

サービス側で座席の割り当てルールを一度変更すれば、3 つの呼び出し元すべてに新しい空席状況が反映されます。

非公開の予約では、アプリが呼び出し元を識別し、その予約だけを対象とするサービスを渡します。返すフィールドはツールが制御します。MCP エンドポイントのマウントと[保護](../guides/authorization.md)は引き続きアプリが担当します。

[TypeScript のツール API](../typescript/tools.md) · [Python のツール API](../python/tools.md)
