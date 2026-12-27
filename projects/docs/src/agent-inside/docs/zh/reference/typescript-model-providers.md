---
title: "模型提供商（TypeScript）"
sourceRevision: efeec42f171928d70b81b16a310e6bc6fd8d65f5ee90513739f9a21e554f6e21
---

在 `createAgent()` 中，将 `model` 设为提供商返回的语言模型。可以使用相同的提供商工厂创建[路由模型和三个分层模型](typescript-models.md#route-questions-by-difficulty)。

## 切换提供商

将 `id` 替换为提供商使用的模型 ID。

| 提供商 | 连接方式 |
| --- | --- |
| OpenAI | `openai(id)`，来自 `@ai-sdk/openai` |
| Anthropic | `anthropic(id)`，来自 `@ai-sdk/anthropic` |
| Google | `google(id)`，来自 `@ai-sdk/google` |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js)，来自 `@openrouter/ai-sdk-provider` |
| Vercel | `gateway(id)`，来自 `ai` |
| Workers AI 绑定 | `@agent-inside/core/cloudflare` 中的 `workersProvider(env.AI, gatewayId, id)` |
| Workers AI 兼容端点 | `@ai-sdk/openai` 中的 `createOpenAI({ baseURL, apiKey }).chat(id)` |
| LiteLLM | 将 `createOpenAI({ baseURL, apiKey }).chat(id)` 指向兼容端点 |

`openai(id)` 使用 Responses API。对于 Chat Completions 端点，请使用 `openai.chat(id)`。

Workers AI 绑定适配器通过已配置的网关使用 Responses API。请安装 `@ai-sdk/openai`，提供 Workers AI 绑定和网关 ID，并使用 `gpt-4.1` 等 OpenAI 模型 ID。

### 检查端点能力

逐个检查端点是否支持工具调用、文件格式、用量报告和带类型的答复。专用路由模型只需具备文本生成能力，即可用 JSON 返回层级和置信度。[传输测试](../../test/providers.mjs)使用官方 SDK 和本地响应。
