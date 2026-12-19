---
title: "Vercel AI Gateway"
sourceRevision: 86618336cf34c96576cf314048d813e5fe43537a1dd90958d72ac39bafbdc7e6
---

保留[空桌查询](../README.md#ask-about-a-table)中的 `tools`。通过 AI SDK 入口将对话发送至网关。

请使用 `ai@^6.0.191` 和 `zod@^4.5.4` 来安装核心组件。在服务器上设置 `AI_GATEWAY_API_KEY`。此预设需要明确的 Gateway API 密钥，包括 Vercel 部分。它会发起付费请求。不需要使用 OpenRouter 或 Workers 相关的凭证。

可以在多个请求之间共享提供商。请针对已授权的对话创建工具和线程。

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { vercelGateway } from '@agent-inside/core/vercel';

const key = process.env.AI_GATEWAY_API_KEY;
if (!key) throw new Error('Set AI_GATEWAY_API_KEY');
const provider = vercelGateway(key);

const agent = createAgent({ model: aiSdk(provider), tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens, turn.usage.cost);
```

对于服务器来说，需要将示例中的“场地”替换为用户级的读取器。在继续处理请求之前，需要将[绑定线程存储功能](../conversations.md#continue-a-thread)分配给同一个用户和租户。

预置的发送分类和审核信息到`typesafe-ai/jev`到[Vercel的決定API](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-decisions)之间。AI SDK6负责生成数据和调用工具。默认的层级为`openai/gpt-6-luna`、`openai/gpt-6.1-terra`和`openai/gpt-6.3-astra`。可以使用`aiSdk(provider, { routine: 'openai/gpt-6.1-terra' })`来覆盖某个层级。

根据《Gateway》的收费标准，包括决策和各个阶段的费用。如果某个费用无法获取，或者没有提供相应的[费率](../usage.md#usage-and-cost)，那么整个轮次的花费就是`null`。
