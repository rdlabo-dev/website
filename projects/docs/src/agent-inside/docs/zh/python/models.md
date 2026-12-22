---
title: "模型 · Python"
sourceRevision: 6375854aef337654d2d8439737868ab49d694975d33dd30a5e9b794b1a052b63
---

要使用工具，请选择支持函数调用的模型。默认由同一模型审核提议的调用。

## 连接模型

在服务器上设置 `OPENAI_API_KEY`。同时安装 `openai` 和 `agent-inside`。此示例使用你现有的 `tables` 工具。调用 `ask` 会发出付费请求。

```python
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def ask(question):
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        return await agent.run(question)
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[文件与带类型的回复](inputs.md) · [请求上下文](../guides/context.md)

## 更换连接

| 提供方 | 连接方式 |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [兼容端点](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 使用已配置的 Chat Completions 客户端 |
| Workers AI | [Workers AI 账户端点](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` 使用 Chat Completions。对于兼容端点，请先配置客户端的基础 URL 和 API 密钥。要使用 LiteLLM 的 `acompletion` 等独立可调用对象，请从 `agent_inside.providers` 导入 `chat`。

支持的功能因模型和端点而异。[传输测试](../../test/providers.py)使用官方 SDK 和本地响应。

## 选择独立的审核模型

要使用 Google 审核提议的调用，请安装 `google-genai`，并同时设置 `GEMINI_API_KEY` 和 `OPENAI_API_KEY`。此示例使用你的 `tables` 工具。调用 `ask` 会发出付费请求。

```python
from openai import AsyncOpenAI
from google import genai
from agent_inside import Agent
from agent_inside.providers import create_google, create_openai

async def ask(question):
    async with AsyncOpenAI() as client, genai.Client().aio as gemini:
        model = create_openai(client)("gpt-4.1")
        google = create_google(gemini)
        reviewer = google("gemini-2.5-flash")
        agent = Agent(model, reviewer=reviewer, tools=[tables])
        return await agent.run(question)
```

审核与生成共用本轮预算。审核模型可以看到参数说明。对于涉及多个工具的查询，它还可以看到其他已获授权的读取操作的名称和字段。变更仍需[人工审批](../guides/approval.md)。

### 决策模型

要审核文本，请将上面为 `reviewer` 赋值的语句替换为 `reviewer = google.decision_model("gemini-decision-2")`。智能体负责提出问题并核对回答。

对于兼容 OpenAI 的 Decisions 端点（包括 Vercel AI Gateway），请使用 `create_openai(client).decision_model(id)`。要支持取消操作，请使用异步客户端。如果审核未完成或被拒绝，本轮会停止，不会切换模型。

仅支持文本的选择题判定服务无法审核附件。如果有可见工具，SDK 会在生成前拒绝文件输入。请选择支持相应格式的审核模型，或在不使用工具的情况下提问。对于自定义连接，请实现 `generate` 和 `review`。参见[模型测试](../../test/model.py)。
