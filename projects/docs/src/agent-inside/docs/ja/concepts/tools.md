---
title: "1 つのツール、3 つの使い方"
sourceRevision: fa49ad9f95592f6c56e08a1eb93ddc5b2f8b0b158e8c3cc65e2278d27b01d168
---

予約サービスがすでに空席のある時間を把握しているとします。営業時間、利用人数、既存の予約を考慮しています。

```ts
await venue.findTables(4)
```

モデルがこのコードについて知る必要があるのは、何をする操作か、どの引数を渡せるか、どんな結果が返るかです。4 人をどの席に案内するかというルールは `venue.findTables` が担います。

## 操作に名前を付ける

公開情報を検索する TypeScript のツールは次のとおりです。質問に答えるのは引き続きサービスです。

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
})

await tables({ guests: 4 })
```

Python では関数名、docstring、型注釈で同じ操作を記述します。

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return venue.find_tables(guests)

tables(4)
```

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

## アプリが引き続き担うこと

サービス側で座席の割り当てルールを一度変更すれば、3 つの呼び出し元すべてに新しい空席状況が反映されます。

非公開の予約では、アプリが呼び出し元を識別し、その予約だけを対象とするサービスを渡します。返すフィールドはツールが制御します。MCP エンドポイントのマウントと[保護](../guides/authorization.md)は引き続きアプリが担当します。

[TypeScript のツール API](../typescript/README.md) · [Python のツール API](../python/README.md)
