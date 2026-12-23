---
title: "はじめに"
sourceRevision: c5be282599eee63322ae9a7232e2c3f3829c3fb9f8d279b86fed96ea04c1229f
---

**あなたのアプリに組み込める AI エージェント。**

ユーザーは使い慣れたアプリを自分の言葉で操作できます。何が変わるかを確認して、実行するかどうかを自分で決められます。

Agent Inside は TypeScript と Python 向けの AI エージェントライブラリです。既存の関数を一度ツールとして定義すれば、アプリ内チャットと MCP サーバーでビジネスロジックと権限を共有できます。

[Playground を試す](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> このリポジトリは 2018 年に [Serverless NestJS](examples/typescript/serverless-nestjs/) として始まり、2026 年に Agent Inside の開発拠点になりました。

## 一度定義して 3 通りに使う

同じ `tables` 関数を**アプリ**、**チャット**、**MCP** で使えます。設定済みの `model` が必要なのはチャットの例だけです。

### TypeScript

**1. アプリから `tables` を直接呼び出す**

<!-- quickstart js -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. チャットエージェントから `tables` を呼び出す**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?')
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
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4)))  # 19:00, 20:00
```

**2. チャットエージェントから `tables` を呼び出す**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?")
```

**3. MCP サーバーで `tables` を公開する**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Python クイックスタート](docs/python/README.md)

変更する場合は[アクションを定義します](docs/guides/approval.md)。承認前に条件が変わると、Agent Inside は改めて承認を求めます。API キーなしで [Playground での再承認を試せます](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。

## Agent Inside を選ぶ理由

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| エージェントループ | ✅ | — | ✅ | ✅ |
| リアルタイムのテキストストリーミング | ✅ | — | ✅ | — |
| MCP 対応 | クライアント | クライアントとサーバー | クライアントとサーバー | サーバー |
| チャットと MCP に共通のツール認可 | — | — | [FGA](https://mastra.ai/docs/auth/fga)（EE） | ✅ |
| チャットでのツール呼び出し前にモデルが意図を確認 | — | — | — | ✅ |
| 組み込みのツール承認機能 | [チャット](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | チャット | フォーム、チャット、MCP |
| プレビューの変更時に再承認を要求 | — | — | — | ✅ |
| ライセンス | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **注記** MCP SDK への貢献の一部には、引き続き MIT ライセンスが適用されます。Mastra のきめ細かな認可（FGA）を本番環境で使うには Enterprise Edition（EE）ライセンスが必要です。
