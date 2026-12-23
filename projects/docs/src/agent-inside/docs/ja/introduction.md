---
title: "はじめに"
sourceRevision: b3f2d2ec75dc091371f0c62a5af2099e8552a832e6bf39102e58852682afbe29
---

**あなたのアプリに組み込める AI エージェント。**

ユーザーは使い慣れたアプリを自分の言葉で操作できます。何が変わるかを確認して、実行するかどうかを自分で決められます。

Agent Inside は TypeScript と Python 向けの AI エージェントライブラリです。既存の関数を一度ツールとして定義すれば、アプリ内チャットと MCP サーバーでビジネスロジックと権限を共有できます。

[Playground を試す](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> このリポジトリは 2018 年に [Serverless NestJS](examples/typescript/serverless-nestjs/) として始まり、2026 年に Agent Inside の開発拠点になりました。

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

ビジネスロジックはアプリで定義し、エージェントの処理は Agent Inside に任せます。

レストランの予約アプリを例に考えてみましょう。

「4 人だといくらですか？」\
「予約を 4 人に変更して」

どちらの依頼からも `{ guests: 4 }` が得られます。見積もりには読み取りを、変更にはアクションを登録し、両方で同じ料金計算の関数を使います。チャットでは、Agent Inside がツールの呼び出し案を会話の内容と照らし合わせて確認します。既定では、アクションは承認を待ってから予約を変更します。

利用者が 200 ドルで承認すると、Agent Inside はアプリに再度プレビューを求めます。ここでアプリが 220 ドルの見積もりを返すと、Agent Inside は予約を変更せずに[改めて承認を求めます](docs/guides/approval.md)。API キーなしで[予約変更を試せます](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval)。**承認**を選ぶと料金の変更をシミュレートできます。デモの予約が更新されるのは **承認 $220** を選んだときだけです。

## 一度定義して 3 通りに使う

API キーなしで [Playground を試せます](https://docs.rdlabo.dev/projects/agent-inside/playground/)。**Restaurant** で **5 人** を選び、空席状況がどう変わるか確認してください。**MCP** に切り替えると、同じツールの入力と出力を確認できます。

### TypeScript

```js
import { tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});

export const tools = { tables };
```

**直接呼び出す**

```js
await tools.tables({ guests: 4 });
```

**エージェントから呼び出す**

```js
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools });
await agent.run('A table for four tonight?');
```

**MCP で公開する**

```js
import { createMcpServer } from '@agent-inside/mcp';

export const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
```

[TypeScript クイックスタート](docs/typescript/README.md)

### Python

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)

tools = [tables]
```

**直接呼び出す**

```python
tables(4)
```

**エージェントから呼び出す**

```python
from agent_inside import Agent

agent = Agent(model, tools=tools)
await agent.run("A table for four tonight?")
```

**MCP で公開する**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1.0.0", tools=tools, allowed_hosts=["booking.example.com"],
)
```

[Python クイックスタート](docs/python/README.md)
