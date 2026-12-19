---
title: "OpenRouter"
sourceRevision: 0ecfcead85166b83f63ca22ed7abcb3f1f8c4eaa0fddfda388c4bd7dc3dab4e8
---

对于[空桌查询](../README.md#ask-about-a-table)，直接适配器可以同时处理生成和审核。使用以下配置可将决策交给独立模型。

[AI SDK 提供商](https://github.com/OpenRouterTeam/ai-sdk-provider)负责生成答案。而[客户的决策](https://openrouter.ai/typesafe/jev-1.14)则利用Jev来进行路由处理和审核工作。请同时在服务器上配置这两个功能。

这个直接的例子中，服务器使用了`OPENROUTER_API_KEY`和`OPENROUTER_MODEL`，并发送了付费请求。在循环内部，可以查看日志`turn.usage`，以了解每一轮的操作情况。

对于AI SDK预设，默认的层级分别为`openai/gpt-6-luna`、`openai/gpt-6.1-terra`和`openai/gpt-6.3-astra`。Jev会考虑当前的问题以及最近的操作情况。每次调用都会产生相应的使用数据，包括执行前的检查以及交付过程中的相关数据。

如需自定义凭据、时限或端点，请用自己的客户端创建连接。

```js
import { openRouterProvider } from '@agent-inside/core/openrouter';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { OpenRouter } from '@openrouter/sdk';

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY');
const chat = createOpenRouter({ apiKey });
const client = new OpenRouter({ apiKey });
const provider = openRouterProvider(chat, client.alpha.decisions);
```

`openRouterJev`默认使用`typesafe/jev-1.14`。它支持官方客户端的`alpha.decisions`资源，因此应用程序可以负责身份验证、超时处理以及SDK的更新。这个阿尔法端点可以独立于聊天功能进行更改。Jev可以获取模型可见的上下文信息，以及需要审核的提议动作或回复。只公开那些被两种服务都认可的数据。

当OpenRouter为所有样本报告成本时，`usage.cost`会将这些成本进行汇总。对于缺失的费用信息，默认的目录会为符合条件的模型提供估算值。可选的[费率](../usage.md#usage-and-cost)功能可以填补这些空缺，比如Jev这样的地方。将`openRouter(key, { pricing: false })`设置为跳过目录请求。同时，确保选中[本轮的 finishReason](../api.md#completion-and-recovery)，即使生成过程失败，也要记录下实际的使用情况。

使用 [Cloudflare 适用于 OpenRouter 的 AI 网关](https://developers.cloudflare.com/ai-gateway/usage/providers/openrouter/) 吗？请将聊天提供商的 `baseURL` 设置为网关的 OpenRouter 端点。不过，Decisions 客户端仍然会单独发送自己的请求。
