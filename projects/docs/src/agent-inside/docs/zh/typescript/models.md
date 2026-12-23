---
title: "模型 · TypeScript"
sourceRevision: 3c2836fa9699280c6b26b77ba8575695c60f7a8ac357d7fe1b3ee53144be6566
---

要使用工具，请选择支持函数调用的模型。默认由同一模型审核提议的调用。

## 连接模型

在服务器上设置 `OPENAI_API_KEY`。同时安装 `@ai-sdk/openai` 和 `@agent-inside/core`。此示例使用你现有的 `tables` 工具。

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[文件与带类型的回复](inputs.md) · [请求上下文](../guides/context.md)

## 更换连接

使用 AI SDK 的 `LanguageModelV4` 模型。

| 提供方 | 连接方式 |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | 使用 `@ai-sdk/anthropic` 中的 `anthropic(id)` |
| Google | 使用 `@ai-sdk/google` 中的 `google(id)` |
| OpenRouter | [Playground 提供方](../../playground) |
| Vercel | 使用 `ai` 中的 `gateway(id)` |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | 使用已配置的兼容端点 |

`openai(id)` 使用 Responses API。对于 Chat Completions 端点，请使用 `openai.chat(id)`。

支持的功能因模型和端点而异。[传输测试](../../test/providers.mjs)使用官方 SDK 和本地响应。

## 选择独立的审核模型

要使用 Google 审核提议的调用，请安装 `@ai-sdk/google`，并同时设置 `GOOGLE_GENERATIVE_AI_API_KEY` 和 `OPENAI_API_KEY`。此示例使用你的 `tables` 工具。

```ts
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'
import { google } from '@ai-sdk/google'

const model = openai('gpt-4.1')
const reviewer = google('gemini-2.5-flash')
const agent = createAgent({ model, reviewer, tools: { tables } })
```

审核共用本轮预算。审核器可查看参数说明。涉及多个工具的查询还可查看其他获授权的读取工具的名称和字段。默认情况下，变更仍需[人工审批](../guides/approval.md)。

### 决策模型

要审核文本，请将上面为 `reviewer` 赋值的语句替换为 `const reviewer = google.decisionModel('gemini-decision-2')`。智能体负责提出问题并核对回答。

TypeScript 支持可处理选择题且能提供原始决策响应的 AI SDK v4 决策模型，包括 OpenAI、Google 和 AI Gateway。使用 Claude 时请选择普通语言模型。如果审核未完成或被拒绝，本轮会停止，不会切换模型。

已有 TypeScript 连接时，也可以使用以下适配器。

| 导入来源 | 作为 `reviewer` 传入的值 |
| --- | --- |
| `@agent-inside/core/openrouter` | 将 `openRouterJev(client.decisions)` 与 OpenRouter SDK v1 的 Decisions 资源搭配使用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

如果已有 Workers AI 绑定并已配置网关，请安装 `@ai-sdk/openai` 以使用 Responses 适配器。从 `@agent-inside/core/cloudflare` 导入 `workersProvider`，并将 `workersProvider(env.AI, gatewayId, 'gpt-4.1')` 作为 `model` 传入。这会将 OpenAI 生成与 Workers Jev 审核结合起来。显式指定 `reviewer` 可以覆盖这一选择。

仅支持文本的选择题判定服务无法审核附件。如果有可见工具，SDK 会在生成前拒绝文件输入。请选择支持相应格式的审核模型，或在不使用工具的情况下提问。对于自定义连接，请实现 AI SDK 的 `doGenerate` 方法。

### 自定义决策提供商

`DecisionProvider` 接收一个输入对象和一个可选的 `AbortSignal`。请返回包含决策的 Promise。

| 字段 | 类型 | 方向 | 含义 |
| --- | --- | --- | --- |
| `instructions` | string | 输入 | 审核指令。 |
| `messages` | LanguageModelV4Prompt | 输入 | 待审核的对话。 |
| `criteria` | 字符串记录 | 输入 | 允许的选项及其判断标准。 |
| `choice` | string 或 `null` | 输出 | 选中的键或不确定的结果。 |
| `tokens` | number | 可选输出 | 本次审核的总用量。 |
