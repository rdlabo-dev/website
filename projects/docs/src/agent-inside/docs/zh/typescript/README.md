---
title: "TypeScript 快速入门"
sourceRevision: 82e9d7eff84a7d95eed5853b49358d66f63c56bfe96dbc89b355ccdd56caa86c
---

计算四人晚餐的价格，然后在聊天或 MCP 中复用 `total`。

## 封装自己的函数

本示例使用 Node.js 24。请安装核心包和 Zod，将代码保存为 `lookup.mjs`，然后运行 `node lookup.mjs`。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const price = guests => guests * 5000
const total = tool({
  description: 'Dinner price in yen',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.int(),
  execute: ({ guests }) => price(guests),
})
console.log(await total({ guests: 4 }))
```

程序会输出 **20000**。应用无需模型即可调用这个[读取工具](../concepts/tools.md)。

## 在聊天中提问

使用模拟模型[在 Playground 中试用聊天](https://docs.rdlabo.dev/projects/agent-inside/playground/)，无需 API 密钥。

要让付费模型使用这个查询功能，请在服务器上设置 `OPENAI_API_KEY`，并将以下示例追加到查询文件中。

`npm install @ai-sdk/openai@4`

```js
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { total } })
const reply = await agent.run('What would dinner for four cost in yen?')
if (reply.finishReason !== 'completed') throw new Error(reply.finishReason)
console.log(reply.text)
```

再次运行文件。回答应给出 20,000 日元的报价，具体措辞由模型决定。如果需要追问，请先使用 `const thread = agent.thread()`，然后每轮都调用 `await thread.run(question)`。参见[智能体循环的工作原理](../concepts/agent-loop.md)。要跨请求重新打开线程，请[使用共享存储](../concepts/agent-loop.md#choose-a-conversation-lifetime)。

## 通过 MCP 公开同一个查询

从[最初的查询](#wrap-your-own-function)开始，省略聊天代码块，以免加载服务器时触发付费模型调用。对于这个公开价格，请在 `tool({ ... })` 中添加 `enabled: true`。私有工具必须检查经过身份验证的调用者的权限。将服务器配置追加到查询文件中。

`npm install @agent-inside/mcp@0.3.0`

```js
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'dinner', version: '1', tools: { total } })
```

将 `server.handle` 挂载为 Fetch 处理程序。处理端点请求前，请先[验证请求身份](mcp.md)。MCP 客户端可以用 `{"guests": 4}` 调用 `total`，得到 20,000 日元的结果。

## 审批与恢复变更

从[预订工具](../../test/booking.ts)开始，了解如何[预览变更、请求审批和恢复丢失的回复](drafts.md#from-a-question-to-a-confirmed-change)。请用服务回执确认写入。

## 使用现有服务器

对于 Workers 上的 Hono 应用，请将智能体挂载到需要身份验证的路由中。使用上面的聊天智能体时，可以写成 `app.post('/chat', c => agent.handle(c.req.raw))`。包的 `workerd` 条件会选择静态导入 Wasm 的方式。如果手动打包，请启用该条件，并将导入的 `.wasm` 作为已编译模块打包。

通过 POST 发送 JSON。若要接收进度事件，请请求 `text/event-stream`。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。若两种格式都不可接受，则在运行智能体前返回 406。

## 复用 TypeScript 模式

直接调用的工具接受 [Standard Schema V1](https://standardschema.dev/) 验证器，包括异步验证器。模型工具、结构化回答和 MCP 需要使用同时实现 Standard JSON Schema V1 的模式。参见 [ArkType 示例](../../test/standard.mjs)。HTTP 处理程序要求使用 Zod 4.x，版本不低于 4.5.4。

请将工具参数定义为对象。Zod 对象保留严格的键检查。使用其他验证器时，可按需配置模式以拒绝未声明的字段。模型调用的输入采用 draft-07，工具结果和 MCP 采用 draft-2020-12。使用转换时，请确保转换后的输出可用模式表示，并保证转换结果具有确定性，以便审批时重新验证原始输入。

## 后续步骤

- [在现有表单中起草、编辑和审批变更](drafts.md)
- [模型连接、文件和带类型的回复](models.md)
- [保护 MCP 端点并审批变更](mcp.md)
- [分页浏览结果并了解对话限制](../../BUILD.md#paging-and-conversation-limits)
- [通过 HTTP 提供聊天服务](../../BUILD.md#app-http-endpoint)
- [与上一版 SDK 的差异](migration.md)
