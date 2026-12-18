---
title: "Cloudflare AI"
sourceRevision: f316611107f363359f60bba321389dce52f4d956c365bdf7d4a52cdbd1a721c5
---

将 Worker 的 AI 绑定与[空桌查询](../README.md#ask-about-a-table)中的 `tools` 一起使用。

## 直接绑定

请将 Workers 作为代理模型来使用。为 Workers AI绑定安装 `zod@^4.5.4`。该配置可以验证在没有 AI SDK 的情况下提供者的响应情况。请配置工作节点的 `AI` 绑定和 `GATEWAY_ID`，然后启用网关上的 Jev。该绑定负责分类、生成和审核任务。

```js
import { createAgent } from '@agent-inside/core';
import { workersProvider } from '@agent-inside/core/cloudflare';

// 在已认证且可以访问 env 的 Worker 处理程序内。
const model = workersProvider(env.AI, env.GATEWAY_ID);
const agent = createAgent({ model, tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens);
```

在模块作用域中导入依赖，在处理程序中运行示例。将示例餐厅替换为已授权的服务，并用 [管理这家商店](../conversations.md#continue-a-thread) 处理追问。使用 `turn.text` 显示结果。配置 [操作回复](../conversations.md#actions-and-existing-tools) 来格式化成功写入后的回复。

若不想依赖 AI SDK，可搭配 `createAgent` 和 Zod 使用 [Worker 直接处理程序](../../../examples/typescript/worker.mjs)。餐厅应用在同一个 Workers 传输层上使用[自定义请求模式和限定作用域的读取操作](../tools.md#define-tools-that-share-a-scope)。

直接连接的预设使用 `gpt-6-luna`、`gpt-6.1-terra` 和 `gpt-6.2-astra`。网关必须有权访问所选模型。可使用 `models: { routine: 'your-model-id' }` 覆盖任意层级，指定的 ID 不含 `openai/` 前缀。自定义请求体请使用 [屏幕示例](../screen.md#use-a-custom-request-and-propose-screen-actions)。常规层的默认输出上限为 1,200 个 token，其他层为 2,400 个。必要时可覆盖 `maxOutputTokens` 或为每个模型提供 `settings`。

餐厅应用传入绝对截止时间，并在核验成员资格后解析工具私有上下文。核心负责 JSON、流式传输和检查点交付。应用自行选择接受的 HTTP 格式并映射应用错误。分类、重试、审核和所有摘要更新共用同一笔月度额度预留。

## 在 Hono 中使用处理程序

在现有的 Hono Worker 中，将 [worker.mjs](../../../examples/typescript/worker.mjs) 复制到入口文件所在目录。安装 Core 和 `zod@^4.5.4`，并配置上述直接绑定。在身份验证中间件之后注册此路由。中间件必须将 `readStock` 设为仅限当前用户和店铺的函数。请将请求体留给处理程序读取，不要提前读取。

```js
import { answerStock } from './worker.mjs';

app.post('/stock', (c) => answerStock(c.env, c.req.raw, c.get('readStock')));
```

成功发送了一个包含 `{"message":"How many red bottles?"}` 的 JSON POST 请求，并读取了 `data.message` 的数据。实时路由系统使用的是 Workers AI。为了在 `npm ci` 之后从仓库根目录中移除该处理程序，请运行 `node --test sdk/typescript/core/test/worker.test.mjs`。该测试会使用虚假的绑定信息，以验证无效的调用 ID 是否会阻止库存数据的读取。

## 改用 HTTP 凭据

这个工人使用其AI绑定功能来处理[Jev](https://developers.cloudflare.com/ai/models/typesafe/jev-1.14.0/)和[Workers AI Chat Completions 端点](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)，以生成答案。AI SDK提供程序则负责处理数据格式问题。该路径同时使用了绑定功能以及HTTP的凭证信息。[这家餐厅的应用程序](#direct-binding)则同时使用了这两种功能。

## 配置 Worker

请安装 Core，以及相关的主机依赖项。

```sh
npm install @agent-inside/core 'ai@^6.0.191' 'zod@^4.5.4' @ai-sdk/openai-compatible@2.0.96
```

将绑定添加到你的Worker的`wrangler.toml`中：

```toml
[ai]
binding = "AI"
```

在Worker环境中配置`ACCOUNT_ID`和`GATEWAY_ID`。将`AI_TOKEN`配置为Worker密钥，并授予Workers的AI访问权限。在网关上启用Jev，然后从`ROUTINE_MODEL`、`REASONING_MODEL`和`ADVANCED_MODEL`中选择三个可用的工具调用模型ID。例如，[Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/)支持函数调用功能。

## 应用代码

请使用经过身份验证的处理器，结合您有权使用的工具、可靠的存储机制以及可信的会话机制来调用`ask`。在成功执行后，将返回的`threadId`保留在该会话中。

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { workersJev } from '@agent-inside/core/cloudflare';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export function ask(env, question, storage, session, tools) {
  const chat = createOpenAICompatible({
    name: 'workers-ai',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/ai/v1`,
    apiKey: env.AI_TOKEN,
  });
  const agent = createAgent({
    model: aiSdk({ model: chat, jev: workersJev(env.AI, env.GATEWAY_ID) }, {
      routine: env.ROUTINE_MODEL,
      reasoning: env.REASONING_MODEL,
      advanced: env.ADVANCED_MODEL,
    }),
    tools,
    storage,
  });
  return agent.run(question, { scope: [session.tenantId, session.userId], threadId: session.threadId });
}
```

该绑定辅助工具会调用`typesafe/jev-1.14.0`函数，并对使用情况进行规范化处理。它会禁用与这些决策相关的网关日志和缓存功能，同时设置1,800毫秒的请求超时时间。如果某个决策无法执行，那么相关的操作或回答就不会被批准。在运行时，系统会首先读取响应成本。如果找不到相应的成本信息，那么系统会等待最多150毫秒，直到找到包含日志ID的匹配网关日志，此时绑定功能才会被启用。系统永远不会启用日志记录功能。如果没有任何可用的成本信息，那么可选的[费率](../usage.md#usage-and-cost)可以为Jev以及每个回答模型提供估算值。如果没有完整的成本分解信息，那么`usage.cost`的值就是`null`。
