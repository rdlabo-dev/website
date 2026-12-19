---
title: "兼容 OpenAI 的 Chat Completions"
sourceRevision: b4c31278096f8ddb35c85584f9f3395984f700781ad51bf79b2e1a906a30d0bc
---

保留[空桌查询](../README.md#ask-about-a-table)中的 `tools`，将模型连接改为自己的端点。

请连接一个支持函数调用、强制选择函数以及并行调用控制的文本模型。请提供一个可信的API根节点，包括其版本信息。适配器会添加`/chat/completions`作为附加信息。对于远程服务，请使用HTTPS协议。当运行此示例时，会发送付费请求。

```ts
import { createAgent } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';

const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  model: process.env.OPENROUTER_MODEL!,
});
const agent = createAgent({ model, tools });
const result = await agent.run('A table for four tonight?');
console.log(result.finishReason, result.text, result.usage.totalTokens);
```

TypeScript适配器使用了“fetch”机制，同时还使用了现有的直接提供者接口。因此，它不需要AI SDK或OpenRouter客户端。

- 所有生成层都使用已配置的模型。而审核流程则通过相同的端点发送请求。可选的`reviewer`模型还可以处理TypeScript类型的路由决策。它能够接收每个决策所需的证据。
- TypeScript使用终端功能来发送最终回复。代理运行环境负责处理任务的分配和授权问题。审核员无法批准该写操作。
- 这些请求是非流式传输的。当配置了输出限制时，TypeScript会发送中止信号，并使用`max_completion_tokens`来实现限制。该端点必须支持这一字段，才能实施限制。
- 该工具可用于生成和审核数据。如果缺少某些计数或价格信息，那么总数值就会无法得到准确的计算。该适配器不会下载价格目录信息。
- 请保留对智能体结束原因的检查。单次模型响应中出现 `finish_reason: "tool_calls"` 只表示中间步骤。

## 选择审核模型

在连接上选择模型。审核端点可接收问题、对话和证据。仅使用获准处理这些数据的端点。

### 迁移独立审核器

要仅将审核请求路由到第二个直连预设，请在调用 `createAgent` 之前组合两个连接。分类仍使用主连接。

```js
const main = primary(primary.models);
const judge = secondary(secondary.models);
const model = {
  ...main,
  models: primary.models,
  jev: input => input.questions.review ? judge.jev(input) : main.jev(input),
};
const agent = createAgent({ model, tools });
```

需要进行分类处理的话，请将`decide`从`defineProvider`处传递过来，或者直接提供`{ models, jev, transport }`连接。通过扩展内置连接，并对其进行封装或替换`jev`，可以保留内置的路由策略。如果你之前已经通过这种方式替换了`jev`以实现分类处理，那么应该将其注册为`decide`。

审核仍独立执行。没有审核结论绝不等于接受。

在服务器端诊断时，按阶段查看 `result.usage.calls`。失败结果可能包含 `failure` 和 `retryAfterMs`。延迟值仅供参考，并不代表可以重试整轮对话。显示回答前请检查终止状态。
