---
title: "模型提供商（Python）"
sourceRevision: f20a184f75abce16866ee782ff5ded39b24022b5a1af711e48190d146e96c2e4
---

在 `Agent` 中，将提供商返回的模型作为 `model` 传入。也可将单独的审核对象作为 `reviewer` 传入。参阅 Core 参考中的[模型要求与审核器选择顺序](python-models.md)。

## 创建提供商

提供商辅助函数位于 `agent_inside.providers`。

| 调用 | 必要输入 | 返回值 |
| --- | --- | --- |
| `create_openai(client)` | 异步 OpenAI 客户端 | 提供聊天和 `decision_model(model)` 的提供商。 |
| `create_google(client)` | 异步 Google 客户端 | 提供聊天和 `decision_model(model)` 的提供商。 |
| `chat(create, model=...)` | Chat Completions 可调用对象和模型 ID | 聊天适配器。 |
| `decision(resource, model=...)` | Decisions 资源和模型 ID | 选择审核器。 |

## 切换提供商

将 `id` 替换为提供商使用的模型 ID。

| 提供商 | 连接方式 |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [兼容端点](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 已配置的 Chat Completions 客户端 |
| Workers AI | [账户专属的 Workers AI 端点](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` 函数使用 Chat Completions。如需使用兼容端点，请先配置客户端的基础 URL 和 API 密钥。

如需将同一适配器连接到其他 Chat Completions 服务，请在创建客户端时传入 API 根 URL。

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

用完后关闭客户端。

### 检查端点能力

验证端点上的函数调用和审核响应。带类型的答复还需要支持 JSON Schema。检查每个端点支持的文件格式、用量报告和取消功能。支持聊天不保证提供 Decisions 端点。

[传输测试](../../test/providers.py)使用官方 SDK 和本地响应。

## 决策端点支持

对于兼容 OpenAI 的 Decisions 端点（包括 Vercel AI Gateway），请使用 `create_openai(client).decision_model(id)`。使用异步客户端以支持取消。

## 自定义提供商

### 无需 API 密钥即可试用提供商

此离线示例无需提供商账户。它回答一个固定问题，并在审核时拒绝所有提案。

```python
from agent_inside import Agent, memory_storage

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

storage = memory_storage()
answer = await Agent(Hours()).run("When do you close?", storage=storage)
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### 实现 `generate` 和 `review`

| 参数 | 使用方 | 含义 |
| --- | --- | --- |
| `question` | 两者 | 当前用户消息。 |
| `system` | 两者 | 本次调用的指令。 |
| `history` | 两者 | 有序的对话和工具结果。 |
| `files` | 两者，可选 | [附件](../python/agent.md#attach-images-and-pdfs)，默认为空。 |
| `tools` | `generate` | 每个可用工具都有 `description` 和 `inputSchema`。只有读取工具包含 `outputSchema`。 |
| `output` | `generate`，可选 | 请求的答复模式，普通文本不提供。 |
| `proposal` | `review` | 待评估的提案。 |
| `description` | `review` | 供审核使用的说明。 |
| `brief`、`verdict_request` | 扩展审核 | 支持时提供额外上下文和判断指令。 |

对话条目可能包含 `previousReads`，其中列出了之前的 `call` 和 `result` 对。请将它们与原问题一起保留，并与当前依据分开。

连接实际提供商时，在每次适用的调用中转发系统指令、问题、历史记录和[文件](../python/agent.md#attach-images-and-pdfs)。不要在模型请求中包含应用私有数据。

| 方法 | 返回值 |
| --- | --- |
| `generate` | `{"text": "..."}` 或 `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`。仅公开所提供的工具。若提供了 `output`，请将符合该模式的 JSON 放入 `text` 中。 |
| `review` | 根据 `system` 的要求对提案及其说明给出判断。若审核失败，返回 `None`。即使提案获准，仍需完成规定的人工审批。 |

将每个值与本次调用的 token 总数配对返回。用量未知时用 `None`。内置适配器仍返回整数或 `None`。从智能体结果的 `result.usage` 读取已报告的明细。设有预算的轮次若缺少所需用量会停止。请让任务取消信号通过异步客户端传播。参阅[提供商测试用例](../../test/model.py)。
