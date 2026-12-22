---
title: "はじめに"
sourceRevision: d33ff1925ce32d9ed43e9d256a781277f688292e48529827305fb67c5062e3e1
---

**あなたのアプリに組み込める AI エージェント。**

ユーザーは使い慣れたアプリを自分の言葉で操作できます。何が変わるかを確認して、実行するかどうかを自分で決められます。

Agent Inside は TypeScript と Python 向けの AI エージェントフレームワークです。既存の関数を一度ツールとして定義すれば、アプリ内チャットと MCP サーバーでビジネスロジックと権限を共有できます。

[Playground を試す](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> このリポジトリは 2018 年に [Serverless NestJS](examples/typescript/serverless-nestjs/) として始まり、2026 年に Agent Inside の開発拠点になりました。

## Agent Inside を選ぶ理由

| TypeScript の機能 | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | **Agent Inside** |
| --- | :---: | :---: | :---: |
| エージェントループ | ✅ | — | ✅ |
| MCP サーバー | — | ✅ | ✅ |
| チャットでの人による承認 | ✅ | — | ✅ |
| チャットでのローカルツール呼び出し前のモデルによるレビュー | — | — | ✅ |
| チャットと MCP での権限の共有 | — | — | ✅ |
| アクションのプレビューから作る読み取り専用ツール | — | — | ✅ |
| プレビューの変更時に再承認を要求 | — | — | ✅ |
| MCP クライアント | ✅ | ✅ | — |
| リアルタイムのテキストストリーミング | ✅ | — | — |

✅ SDK または公式パッケージ · — アプリまたはサードパーティ製ライブラリ

AI SDK と MCP SDK は、AI エージェントや MCP サーバーの構築に役立ちます。Agent Inside は既存のアプリに AI エージェントを組み込むために設計されています。

**「4 人だといくらですか？」**\
**「予約を 4 人に変更して」**

どちらも `{ guests: 4 }` になります。予約の変更を求めているのは一方だけです。

チャットでは、Agent Inside が実行前にツールの呼び出しを会話の内容と照らし合わせて確認します。見積もりなら予約は 2 人のままです。変更なら 4 人分の料金を表示し、承認を待ちます。確定前に料金が変わると、改めて承認を求めます。

開発者はツールの処理に集中できます。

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
