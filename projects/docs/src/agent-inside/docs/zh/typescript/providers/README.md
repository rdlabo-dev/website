---
title: "选择连接方式"
sourceRevision: 38062eed6a5433929917a4f9107f6c50cb9ddbfc501f8a1d635dd6c76a35f305
---

更换模型时保留[空桌查询](../README.md#ask-about-a-table)。选择服务器现有的连接方式。

如果端点支持强制指定函数和 `parallel_tool_calls`，请从 [直接连接 Chat Completions 适配器](chat-completions.md) 开始。如果应用已经在使用 AI SDK 模型，请保留该模型并使用 [AI SDK 适配器](#ai-sdk)。两种方式都可以使用相同的应用工具。

| 实现 | 回答模型 | 分类与审核 (Jev) |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| [Chat Completions](chat-completions.md) | 与OpenAI兼容的文本模型 | 在同一端点或另一个端点上进行的独立函数调用 |
| [AI SDK](#ai-sdk) | 一种或多种兼容的工具调用模型 | `aiSdkDecisions(model)`，或者你的决策函数 |
| [OpenRouter](openrouter.md) | OpenRouter AI SDK 提供商 | `openRouterJev(client.alpha.decisions)` |
| [Vercel AI Gateway](vercel.md) | AI SDK Gateway | 带有 `typesafe-ai/jev` 的 Gateway Decisions |
| [Cloudflare AI](cloudflare.md) | Workers AI 绑定 | `workersJev(env.AI, env.GATEWAY_ID)` |

该根节点可以接受没有AI SDK或Zod的直接提供者。对于某种AI SDK模型，需要从`@agent-inside/core/ai-sdk`中导入`aiSdk`。保持根工厂以及相同的应用程序工具不变。核心组件不需要Cloudflare运行环境或OpenRouter客户端。

一个模型就可以同时处理分类、生成和审核任务。即便只是简短的回答，也可能需要使用三个不同的模型。对于AI SDK这个预设任务来说，需要一个能够做出结构化决策的模型。而自定义的`defineProvider`任务则只需要`generate`这个模型以及相关的功能。默认的决策适配器则只需要一个名为`decide`的功能。如果需要使用专门的分类和审核服务，那么就需要明确提供`decide`这个参数。在直接运行时，即使是对文本内容的回复，也需要调用相应的功能。只有那些被明确标记为可以执行相关操作的工具才符合这一要求。如果没有任何合适的工具可用，那么运行就会在再次生成内容之前就停止了。

## 保持不变的部分

在根节点处使用`createAgent({ model, tools })`来实现直接连接，同时也可以使用`aiSdk(...)`。在每一个预设中，将工具注册到`tool({ kind: ToolKind.Read, ... })`、`ToolKind.Action`或`ToolKind.Proposal`上。使用`thread.run(message)`，并阅读`turn.text`、`turn.usage`和`turn.trace`中关于各种提供者的信息。使用[限定作用域的会话线程](../conversations.md#continue-a-thread)来实现持久性。简单的`budget: { limitTokens, usedTokens }`则可以在各个预设之间正常使用。

对于 `agent.run` 和 `thread.run`，根入口的 API 都会在 `text` 中返回字符串。两种传输方式都会直接返回 [操作回复](../conversations.md#actions-and-existing-tools)。如需应用特定的结果，请使用 [带类型的回复](../structured.md)。

## 传输方式的影响

|                       | AI SDK 模型、OpenRouter、Vercel | 直接绑定 Workers |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 应用工具 | 以 Core `tool` 的方式声明 | 以 `ToolKind` 来声明该操作。 |
| 保留意见/不赞同 | `reservedTokens` 与 `maxTurnTokens` | `reservedResponseTokens` 与 `maxOutputTokens` |

对于没有AI SDK的项目，可以使用[SDK 免費的工人处理程序](../../../examples/typescript/worker.mjs)。在每次运行时传递[allowedTools](../http.md#per-user-tool-permissions)，以缩小目录范围。对于用户界面设计和每屏幕的展示效果，则应使用[屏幕规划](../screen.md)。

## AI SDK

先选择一个支持工具调用和结构化输出的 AI SDK 模型。三个层级以及路由和审核均使用同一实例。每个阶段仍会单独调用模型并计费。

```ts
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import type { LanguageModel } from 'ai';
import { z } from 'zod';

export function connect(languageModel: LanguageModel, count: (sku: string) => number) {
  const model = aiSdk(languageModel);
  const tools = {
    stock: tool({
      kind: ToolKind.Read,
      description: 'Check stock by SKU',
      inputSchema: z.object({ sku: z.string() }),
      outputSchema: z.number().int(),
      execute: ({ sku }) => count(sku),
    }),
  };
  return createAgent({ model, tools });
}
```

请通过更换模型结构以及相关的导入方式，来切换到直接连接模式。请保持相同的目录、授权和审批存储设置不变。直接连接模式下的`reviewer`和`models`设置仅适用于直接连接模式。

对于托管工具、自定义层级或 OpenRouter 和 Vercel 预设，请使用 `createAgent({ model: aiSdk(provider), tools })`。例如，提供商可以提供 `{ models: { routine, reasoning, advanced }, jev: aiSdkDecisions(reviewer) }`。请根据模型能力和实际费率选择模型，将符合要求且费用最低的模型放在 `routine` 中。OpenRouter 默认读取模型目录。传入 `openRouter(key, { pricing: false })` 可跳过目录请求。若目录不可用或请求超过一秒，运行时优先采用手动设置的费率，否则保留配置的顺序。

AI SDK适配器要求对路由决策有较高的信任度。如果缺少某个评分值，那么就无法确定应该采用哪种路由方式，也无法强制选择某种特定的路由方式。其他评价则仍然以分类形式呈现。

自定义 Jev 连接接收 `{ state, questions }`，第二个参数 `AbortSignal` 可选。返回值为 `{ answers, tokens }`，还可包含模型、输入和输出计数以及成本。可运行的配置见各提供商示例链接。

### Workers 请求时限

对于结构化的 Workers AI 提供程序，`workersProvider(ai, gatewayId, { deadlineMs: 100_000 })` 会为每个提供程序连接重新设置截止时间。分类和生成共享剩余时间。每次调用的 `timeoutMs` 仍会限制每次生成的时长。可指定相对时长或绝对的 `deadline`。网关超时不会取消应用工具的执行。

## 连接自有模型服务

请使用 `defineProvider` 来自 `@agent-inside/core/provider`，以提供一个决策函数以及工具调用模型。该适配器条目没有 SDK 的依赖关系。

```ts
const model = defineProvider({
  models: 'inventory-model',
  capabilities: { 'inventory-model': { tools: true, maxOutputTokens: true } },
  decide,
  generate,
});
const agent = createAgent({ model, tools });
```

`decide(input, signal)`负责回答关于路由和审核的相关问题。`generate(query)`会收到所选的模型、`input`中的消息、工具声明，以及可选的必填工具名称以及取消信号。返回包含解析后的参数的调用结果，并报告两条路径上的令牌使用情况。当提供`query.maxOutputTokens`时，必须强制执行该值。

在分层路由中，需要传递 `models: { routine, reasoning, advanced }`，并声明每个模型ID的功能。在分类之前，运行时会将一个层提升到下一个具有相应功能的层，这包括重试和汇总操作。高级层必须支持工具的使用，因为即使是最终的回复也使用了工具。如果无法明确指定输出限制，那么运行将会在推理之前被拒绝。

## 在 AI SDK 模型中使用附件

请声明每个有效模型所接受的MIME类型以及总字节限制。使用由SDK所报告的模型ID。确保不同提供商使用的模型ID是唯一的。

```ts
const agent = createAgent({
  model: aiSdk({
    models: { routine: small, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
  }),
});

const result = await agent.run({
  content: [
    { type: 'text', text: 'Describe the label.' },
    { type: 'image', mediaType: 'image/png', data: pngBytes },
  ],
});
```

请使用经过验证的、可信的字节数据(`Uint8Array`)来处理图像、音频以及文件部分内容。主机会验证文件的类型是否与所声明的MIME类型相符。每个请求最多可以包含32个部分，以及10 MiB的二进制数据。不过，仍然受到提供者设定的限制。如果没有任何模型能够接受所有的附件，那么请求在加载历史记录之前就会被拒绝。对于包含附件的请求，任何SDK `unsupported`级别的警告都会阻止其继续处理。不过，这种使用情况仍然会被计入总使用量中。当难度超过可用的等级时，处理过程就会停止。

默认情况下，只有生成模型会收到这些字节数据。文本审核人员可以检查数据的相关性以及业务相关的证据，但他们无法验证文本的转录结果或视觉观察结果。对话历史记录中仍然保留着占位符以及答案，而这些答案中可能包含敏感信息。请重新发送附件，以便进行再次检查。至于数据恢复方面，请配置[文物存储](../execution.md#durable-attachments)。

### 审核图像和音频

要检查转录结果，可以将视觉观察或提出的操作与原始输入进行比对。可以单独选择一个可信的审核员来进行这项工作。同时，可以独立地指定其接受的MIME类型以及总字节限制。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk, aiSdkDecisions } from '@agent-inside/core/ai-sdk';

const agent = createAgent({
  model: aiSdk({
    models: { routine: vision, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
    reviewMedia: {
      mediaTypes: ['image/png'],
      maxBytes: 500_000,
      decide: aiSdkDecisions(trustedReviewer),
    },
  }),
});
```

每次对提案的审核过程中，都可以再次发送附件。只需配置一个能够接收原始输入和审核证据的服務即可。自定义的决策回调会在`input.media`中接收新的文档副本，其中包括文本部分。分类、压缩以及仅处理文本的操作仍然可以使用`jev`，而无需使用媒体文件。审核过程可以拒绝某些操作。不过，对于提交审批和申请的操作来说，仍然需要相应的权限。

当该功能启用时，媒体审核要求所有附件都必须是被认可的图片或音频片段。如果文件类型不受支持，或者文件大小超过限制，那么请求就会被拒绝。出现“SDK不受支持”的警告时，审核结果将被无效化，但文件仍然会被处理。在这种模式下，无法继续进行仅基于文本的操作。

对于自定义的审查回调，需要以 `satisfies ModelProvider` 从 `@agent-inside/core/ai-sdk` 来声明该提供者，这样 TypeScript 就能推断出决策的输入和信号。

## 验证附件支持

在构建完成后，请运行 `node --test sdk/typescript/core/test/media-providers.test.mjs`。该工具会处理从 OpenAI Chat、Gemini、Vertex Express、Anthropic 以及 OpenRouter 发送来的序列化请求，采用离线传输方式进行处理。它涵盖了 JPEG、PNG 格式的数据处理，还有动作与回答的审核流程，以及在处理到无效反馈后是否拒绝执行请求的情况。而 WAV 的审核则涉及 Chat、Gemini、Vertex 以及 OpenRouter。而接受字节数据的适配器则无法充分发挥特定模型的功能。

对于一项**收费**的“选择加入”检查，需要准备两张相同物品的合成固态蓝色图片。确保模型能够处理图像输入、工具调用以及结构化审核功能。在提供商的预算限制范围内，分别执行每个案例的测试。

```js
import { readFile } from 'node:fs/promises';
import { checkLabels } from './eval/media.mjs';

const jpg = { mediaType: 'image/jpeg', data: await readFile('blue.jpg') };
const png = { mediaType: 'image/png', data: await readFile('blue.png') };
for (const images of [[jpg], [png], [jpg, png]]) {
  console.log(await checkLabels(model, images));
}
```

这个检查需要精确地查找一次“蓝色”这个颜色，然后最终得到17这个数字。如果涉及到多张图片，那么还需要判断这些图片是否展示了不同的产品，或者同一产品的不同视角。仅仅完成一次检查是无法确定正确的结果的。
