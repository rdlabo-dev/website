---
title: "模型 · Python"
sourceRevision: a545e25fb84fa9c2145dbc66930fc9de9f48468ef11d701b65c32b1502de69ed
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

要让同一适配器连接 Chat Completions 服务，请在创建客户端时传入该服务的 API 根地址。

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

使用后请关闭客户端。用目标端点验证函数调用和审核答复。带类型的答复还要求支持 JSON 模式。请逐个连接检查文件格式、用量统计和取消操作。仅有兼容的聊天路由并不意味着提供了 Decisions 端点。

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

审核共用本轮预算。审核器可查看参数说明。涉及多个工具的查询还可查看其他获授权的读取工具的名称和字段。默认情况下，变更仍需[人工审批](../guides/approval.md)。

### 决策模型

要审核文本，请将上面为 `reviewer` 赋值的语句替换为 `reviewer = google.decision_model("gemini-decision-2")`。智能体负责提出问题并核对回答。

对于兼容 OpenAI 的 Decisions 端点（包括 Vercel AI Gateway），请使用 `create_openai(client).decision_model(id)`。要支持取消操作，请使用异步客户端。如果审核未完成或被拒绝，本轮会停止，不会切换模型。

只接受文本的选择服务无法审核附件。有可见工具时，SDK 会在生成前拒绝文件。请选择支持这些格式的审核器，或在不使用工具的情况下提问。

提供商辅助函数位于 `agent_inside.providers`。

| 调用 | 必需输入 | 返回值 |
| --- | --- | --- |
| `create_openai(client)` | 异步 OpenAI 客户端 | 提供聊天和 `decision_model(model)` 的提供商。 |
| `create_google(client)` | 异步 Google 客户端 | 提供聊天和 `decision_model(model)` 的提供商。 |
| `chat(create, model=...)` | Chat Completions 可调用对象和模型 ID | 聊天适配器。 |
| `decision(resource, model=...)` | Decisions 资源和模型 ID | 选择审核器。 |

## 自定义连接

| 参数 | 使用方 | 含义 |
| --- | --- | --- |
| `question` | 两者 | 当前用户消息。 |
| `system` | 两者 | 本次调用的指令。 |
| `history` | 两者 | 有序的对话和工具结果。 |
| `files` | 两者，可选 | [附件](inputs.md#files)，默认为空。 |
| `tools` | `generate` | 可用工具的定义。 |
| `output` | `generate`，可选 | 请求的答复模式，普通文本不提供。 |
| `proposal` | `review` | 待评估的提案。 |
| `description` | `review` | 供审核使用的说明。 |
| `brief`、`verdict_request` | 扩展审核 | 支持时提供额外上下文和判断指令。 |

此离线示例无需提供商账户即可试用 SDK。它只回答一个固定问题，拒绝审核任何提案。

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 pm."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 pm."
```

实际连接时，在每次适用的调用中转发所提供的系统指令、问题、历史记录和[文件](inputs.md#files)。请勿将应用的私有上下文放入模型请求。

| 方法 | 应返回的内容 |
| --- | --- |
| `generate` | `{"text": "..."}` 或 `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`。仅公开所提供的工具。若提供了 `output`，请将符合该模式的 JSON 放入 `text` 中。 |
| `review` | 根据 `system` 的要求对提案及其说明给出判断。若审核失败，返回 `None`。即使提案获准，仍需完成规定的人工审批。 |

将每个值和该次调用的 token 总数成对返回。用量未知时使用 `None`。若缺少必需的用量数据，设有预算的轮次将停止。允许任务取消通过异步客户端传播。请参阅[预设响应的提供商示例](../../test/model.py)。
