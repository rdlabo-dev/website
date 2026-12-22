---
title: "1 つのツール、3 つの使い方"
sourceRevision: 7b0aa4b835e461d0209b7639b1442c9368242692cc293411001eb55a23c00829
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

フォーム、チャット、MCP から同じ `update` アクションで予約を変更できます。直接呼び出すと、既定では変更が直ちに実行されます。アプリ側ですでに確認処理を行っている場合は、この方法を使います。

[スレッドでの承認](../guides/approval.md)を使うには、エージェントに変更案を送るか、MCP でアクションを公開します。フォームでもモデルなしで `agent.run(proposal)` を使えます。

## アプリが引き続き担うこと

サービス側で座席の割り当てルールを一度変更すれば、3 つの呼び出し元すべてに新しい空席状況が反映されます。

非公開の予約では、アプリが呼び出し元を識別し、その予約だけを対象とするサービスを渡します。返すフィールドはツールが制御します。MCP エンドポイントのマウントと[保護](../guides/authorization.md)は引き続きアプリが担当します。

[TypeScript のツール API](../typescript/README.md) · [Python のツール API](../python/README.md)
