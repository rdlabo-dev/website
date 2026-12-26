---
title: "はじめに"
sourceRevision: "e75d2e9ab002356126e174d5663328f111078e20485d15743902861ce3f6fc1b"
---

**AI エージェントに必要なものは、すでにアプリに揃っています。**

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

Agent Inside は既存の関数を AI エージェントのツールに変えます。ビジネスロジックと権限をそのまま使って、アプリに AI チャットと MCP サーバーを追加できます。

> このリポジトリは 2018 年に [Serverless NestJS](examples/typescript/serverless-nestjs/) として始まり、2026 年に Agent Inside の開発拠点になりました。

## 一度定義して 3 通りに使う

同じ `tables` 関数を**アプリ**、**チャット**、**MCP** で使えます。設定済みの `model` が必要なのはチャットの例だけです。

> 0.6.1 で関数を直接呼び出す場合は `storage` を省略してください。チャットでは引き続き指定します。

### TypeScript

**1. アプリから `tables` を直接呼び出す**

<!-- quickstart js -->

```js
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. チャットエージェントから `tables` を呼び出す**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?', { storage })
```

**3. MCP サーバーで `tables` を公開する**

```js
import { createMcpServer } from '@agent-inside/mcp'

const mcp = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[TypeScript クイックスタート](docs/typescript/README.md)

### Python

**1. アプリから `tables` を直接呼び出す**

<!-- quickstart python -->

```python
from agent_inside import memory_storage, tool

storage = memory_storage()

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4, storage=storage)))  # 19:00, 20:00
```

**2. チャットエージェントから `tables` を呼び出す**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?", storage=storage)
```

**3. MCP サーバーで `tables` を公開する**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Python クイックスタート](docs/python/README.md)

変更する場合は[アクションを定義します](docs/typescript/approval.md)。承認前に条件が変わると、Agent Inside は改めて承認を求めます。API キーがなくても、[Playground で再承認を試せます](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。

## Agent Inside を選ぶ理由

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| エージェントループ | ✅ | — | ✅ | ✅ |
| リアルタイムのテキストストリーミング | ✅ | — | ✅ | ✅ |
| MCP 対応 | クライアント | クライアントとサーバー | クライアントとサーバー | サーバー |
| チャットと MCP に共通のツール認可 | — | — | [FGA](https://mastra.ai/docs/auth/fga)（EE） | ✅ |
| チャットでのツール呼び出し前にモデルが意図を確認 | — | — | — | ✅ |
| 組み込みのツール承認機能 | [チャット](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | チャット | フォーム、チャット、MCP |
| プレビューの変更時に再承認を要求 | — | — | — | ✅ |
| ライセンス | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **注記** MCP SDK への貢献の一部には、引き続き MIT ライセンスが適用されます。Mastra のきめ細かな認可（FGA）を本番環境で使うには Enterprise Edition（EE）ライセンスが必要です。

## 1 ターンの処理の流れ

チャットでは、モデルが次のステップを 1 つずつ提案します。[共通の Rust ランタイム](runtime/BOUNDARIES.md)が、レビューや再試行を行うタイミングと、承認を待つために処理を一時停止するタイミングを決めます。SDK は権限を確認してツールを実行します。MCP クライアントは独自のループを実行します。

```mermaid
flowchart TD
    Start[User request and authorized tools] --> Model[Generate next step]
    Model -->|Reply| Reply[Validate and reply]
    Model -->|Tool call| Review[Validate arguments and review]
    Review -->|Rejected| Model
    Review -->|Read| Read[Run tool and add evidence] --> Model
    Review -->|Change| Offer[Show a new preview for approval]
    Offer -->|Approved| Check{Terms unchanged?}
    Check -->|No| Offer
    Check -->|Yes| Commit[Commit and save receipt]
```

[Agent Harness によるターンのレビュー](docs/concepts/agent-loop.md)、[承認の取得](docs/typescript/approval.md)、[応答が届かなかった場合の復旧](docs/reference/errors.md#when-the-outcome-is-unknown)について詳しく説明します。
