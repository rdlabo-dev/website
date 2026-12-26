---
title: "快速入门（TypeScript）"
sourceRevision: 7e177a658db71d3dcfed5bdb81b735f3a045506b67c3805275d2f2a247858c27
---

只需定义一次 `tables` 来回答“今晚有四人桌吗？”，就能在应用、聊天和 MCP 中使用。

## 安装

<!-- text=readme-dependencies -->
安装 Agent Inside 和 Zod。

```sh id=quickstart-install-core
npm install @agent-inside/core zod
```

## 定义工具

用 `tool()` 定义 `tables` 函数，根据人数返回今晚的可用时段。

```ts id=quickstart-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

## 使用工具
### 1. 直接调用工具

调用 `tables` 查询四人桌的可用时间。

```ts id=quickstart-call-tables
const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

### 2. 在聊天中使用工具

将 OpenAI 模型和 `tables` 传给 `createAgent()`，即可在聊天中提出相同问题。提供商可能对模型调用收费。

```sh id=quickstart-install-openai
npm install @ai-sdk/openai
```

[创建 OpenAI API 密钥](https://platform.openai.com/api-keys)并设置环境变量 `OPENAI_API_KEY`。

```sh
export OPENAI_API_KEY='your-api-key'
```

<!-- text=readme-api-key -->
`openai()` 函数会自动从此变量读取密钥。

```ts id=quickstart-chat
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { tables } })
const reply = await agent.run('Can you seat four tonight?', { storage })
if (reply.status === 'completed') {
  console.log(reply.output)
}
```

答复示例

> 19:00 和 20:00 有空桌。

### 3. 通过 MCP 公开工具

将 `tables` 传给 `createMcpServer()`，让支持 MCP 的外部 AI 应用查询余位。服务器无需模型或 API 密钥。

```sh id=quickstart-install-mcp
npm install @agent-inside/mcp
```

```ts id=quickstart-mcp-server
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

<!-- text=readme-serve-mcp -->
将处理程序 `request => server.handle(request)` 挂载到 `/mcp`。[从 MCP 客户端调用工具](../examples/typescript-mcp.md#call-the-tool)，确认四人查询返回 `19:00` 和 `20:00`。

## 小结

应用、聊天智能体和 MCP 服务器调用同一个 `tables` 函数。余位规则改变时，只需在一处更新。

### 延伸阅读

| 目标 | 指南 |
| --- | --- |
| 复用现有函数并按用户控制访问 | [工具](tools.md) |
| 为应用添加 AI 聊天 | [智能体](agent.md) |
| 在数据库中保存对话历史和执行状态 | [存储](storage.md) |
| 在运行工具前请求审批 | [审批](approval.md) |
| 控制 MCP 服务器的访问权限 | [MCP 身份验证与授权](authorization.md) |
