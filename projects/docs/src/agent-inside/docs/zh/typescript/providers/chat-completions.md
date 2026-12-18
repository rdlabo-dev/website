---
title: "兼容 OpenAI 的 Chat Completions"
sourceRevision: b3bdca661485e17b8690414c7bad1ca9a3a928c48d53590d8b8dc65d260563a5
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

使用 `createAgent({ model, reviewer })` 来连接两个直接模型。每个模型都可以使用自己的 API 根节点、模型标识符以及凭据。请选择一个可信的审核端点，以便能够接收问题、对话以及相关证据。对于根节点的设置，需要将 `createAgent({ provider })` 迁移到 `createAgent({ model: provider })` 中。旧的密钥将被拒绝使用。对于分层连接，则应使用 `createAgent({ model, models: { routine: 'small', reasoning: 'medium', advanced: 'large' } })`，并指定该连接的 ID。

对于内置的决策流程来说，当没有额外的路由问题时，只需要使用一个有效的模型来预测难度。现在，一个简单的解决方案需要两个步骤：生成结果和审核结果。读取选择信息、设定约束条件、明确分类以及多模型路由仍然需要用到相应的分类器。
### 迁移独立审核模型

现在，分类工作仍然基于主要连接进行，即使有单独的评审员负责处理这些请求也是如此。请确保主要端点能够接收相关的路由信息及其相关上下文信息。即使只有一个模型被使用，也可以进行明确的分类操作。连接级别的`reviewer`字符串会指定用于分类和默认评审的模型。而代理级别的`reviewer`则只覆盖评审部分，使用自己的端点以及相应的凭据来进行处理。

需要进行分类处理的话，请将`decide`从`defineProvider`处传递过来，或者直接提供`{ models, jev, transport }`连接。通过扩展内置连接，并对其进行封装或替换`jev`，可以保留内置的路由策略。如果你之前已经通过这种方式替换了`jev`以实现分类处理，那么应该将其注册为`decide`。

审核仍独立执行。没有审核结论绝不等于接受。

在服务器端诊断时，按阶段查看 `result.usage.calls`。失败结果可能包含 `failure` 和 `retryAfterMs`。延迟值仅供参考，并不代表可以重试整轮对话。显示回答前请检查终止状态。
