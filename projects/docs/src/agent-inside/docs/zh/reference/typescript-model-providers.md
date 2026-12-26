---
title: "模型提供商（TypeScript）"
sourceRevision: 60e42fb1bcc119c222d20048362be9429661c4cd032fdd34aae1123ca322a459
---

在 `createAgent()` 中，将 `model` 设为提供商返回的语言模型。也可将审核模型或函数作为 `reviewer` 传入。参阅 Core 参考中的[模型类型与审核器选择顺序](typescript-models.md)。

## 切换提供商

将 `id` 替换为提供商使用的模型 ID。

| 提供商 | 连接方式 |
| --- | --- |
| OpenAI | `openai(id)`，来自 `@ai-sdk/openai` |
| Anthropic | `anthropic(id)`，来自 `@ai-sdk/anthropic` |
| Google | `google(id)`，来自 `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js)，来自 `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)`，来自 `ai` |
| Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)`，来自 `@ai-sdk/openai` |
| LiteLLM | 将 `createOpenAI({ baseURL, apiKey }).chat(id)` 指向兼容端点 |

`openai(id)` 使用 Responses API。对于 Chat Completions 端点，请使用 `openai.chat(id)`。

### 检查端点能力

检查端点对工具调用、文件格式和带类型答复的支持。[传输测试](../../test/providers.mjs)使用官方 SDK 和本地响应。

## 决策端点支持

TypeScript 支持能处理选择题并公开原始决策的 AI SDK v4 决策模型，包括 OpenAI、Google 和 AI Gateway。Claude 请使用常规语言模型。

也可将现有决策服务的以下适配器作为 `reviewer` 传入。

| 导入来源 | `reviewer` 的值 |
| --- | --- |
| `@agent-inside/core/openrouter` | 将 `openRouterJev(client.decisions)` 与 OpenRouter SDK v1 的 Decisions 资源搭配使用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Workers AI Responses 适配器需要 Workers AI 绑定、已配置的网关和 `@ai-sdk/openai`。导入 `workersProvider`（来自 `@agent-inside/core/cloudflare`），并将 `workersProvider(env.AI, gatewayId, 'gpt-4.1')` 作为 `model` 传入。OpenAI 负责生成，Workers Jev 负责审核。

## 自定义决策提供商

[`DecisionProvider`](@agent-inside.core.md#decisionprovider) 函数接受输入对象和可选的 `AbortSignal`，返回解析为决策的 Promise。

| 字段 | 类型 | 方向 | 含义 |
| --- | --- | --- | --- |
| `instructions` | string | 输入 | 审核指令。 |
| `messages` | LanguageModelV4Prompt | 输入 | 待审核的对话。 |
| `criteria` | 字符串记录 | 输入 | 允许的选项及其判断标准。 |
| `choice` | string 或 `null` | 输出 | 选中的键或不确定的结果。 |
| `tokens` | number | 可选输出 | 本次审核的总用量。 |
