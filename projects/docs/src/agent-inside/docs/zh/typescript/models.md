---
title: "模型与结构化输出"
sourceRevision: f62d173662f042898ea5241aa27ccb73aead8806e5923651f9b33535c44f6067
---

默认情况下，模型还会审核提议的调用。使用工具时请选择支持函数调用的模型。此示例使用服务器上的 `OPENAI_API_KEY`。调用 `run` 会产生模型使用费用。

`npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4`

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model })
const reply = await agent.run('Translate "dinner" into Japanese.')
if (reply.finishReason === 'completed') console.log(reply.text)
```

运行[智能体](agent.md)和线程时可以传入相同的选项。

## 发送图片

从应用中提供 JPEG 字节数据。请选择支持图片输入的模型。

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## 请求带类型的回复

本示例需要 Zod，请运行 `npm install zod@^4.5.4` 进行安装。

通过 `output` 指定模型最终回复的格式。工具的结果模式则描述服务数据。为提高兼容性，请使用只含必填字段、不允许额外属性的对象。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

同一次调用可以同时使用 `files` 和 `output`。使用输出前请检查是否发生中断。回执来自服务，不会触发再次生成。若带类型的回答无效，在剩余预算内可以仅针对回答重试一次。无效回答不会保存。即使 JSON 格式有效，也可能包含不准确的事实。

## 发送多个文件

可以按顺序一起传入图片、音频和文档。请使用 `File`、指定了类型的 `Blob` 或 `{ mediaType, data: Uint8Array, filename? }`。

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。包含附件时，如果 AI SDK 发出不支持某项功能的警告，本轮会停止，因为该警告可能意味着文件缺失。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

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

## 为单轮对话提供应用信息

将私有服务与权限保存在 `context` 中。要让模型了解当前选中的内容，请只传入它需要的公开字段。

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

| 需求 | 提供的参数 |
| --- | --- |
| 向模型提供可信规则 | `instructions`，例如 `"Quote in JPY"` |
| 共享本次请求的数据 | `ephemeral`，例如当前场所的信息 |
| 向 `agent.run()` 传入已有对话 | `prior`，按顺序排列的问答对，例如 `[["Dinner?", "How many guests?"]]` |

包括 `instructions` 在内的指导信息序列化后不能超过 64 KiB。界面数据和之前的对话合计不能超过 16 KiB。添加附件之前，包含工具定义的完整模型请求也不能超过 64 KiB。生成和审核环节都能看到这些内容。存储不会将这些字段复制到历史记录中，但回复和提案可能会重复其中的内容。线程和 HTTP 使用各自的历史记录。在服务器调用 `handle` 时设置 `instructions` 和 `ephemeral`。客户端无法通过请求体设置它们。

## 选择独立的审核模型

保留现有的 `model` 和 `tools`，将第二个模型作为 `reviewer` 传入。两个模型共用本轮预算。审核模型可以看到传入参数的说明。对于涉及多个工具的查询，还能看到其他获授权读取工具的名称和字段名。变更仍需人工审批。使用 Google 时请安装 `@ai-sdk/google`。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

审核文本时可以使用专用决策模型。智能体负责提出问题并核对回答。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript 支持可处理选择题且能提供原始决策响应的 AI SDK v4 决策模型，包括 OpenAI、Google 和 AI Gateway。使用 Claude 时请选择普通语言模型。如果审核未完成或被拒绝，本轮会停止，不会切换模型。

已有 TypeScript 连接时，也可以使用以下适配器。

| 导入来源 | 作为 `reviewer` 传入的值 |
| --- | --- |
| `@agent-inside/core/openrouter` | 将 `openRouterJev(client.decisions)` 与 OpenRouter SDK v1 的 Decisions 资源搭配使用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

如果已有 Workers AI 绑定并已配置网关，请安装 `@ai-sdk/openai` 以使用 Responses 适配器。从 `@agent-inside/core/cloudflare` 导入 `workersProvider`，并将 `workersProvider(env.AI, gatewayId, 'gpt-4.1')` 作为 `model` 传入。这会将 OpenAI 生成与 Workers Jev 审核结合起来。显式指定 `reviewer` 可以覆盖这一选择。

选择题判定服务无法审核附件。如果有任何可见工具，且该服务只支持文本，SDK 会在生成前拒绝文件输入。没有工具时，附带文件的提问仍可正常使用。请改用支持所有输入格式的审核模型。自定义连接需要实现 AI SDK 的 `doGenerate` 方法。
