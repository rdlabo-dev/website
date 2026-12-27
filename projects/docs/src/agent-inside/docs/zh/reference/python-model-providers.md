---
title: "模型提供商（Python）"
sourceRevision: c866c48428e067a8c7acc70739c7c1467422f4bdf8a4db932ae3e98c2177dbc4
---

将提供商返回的模型传给 `Agent`。可以使用相同的提供商工厂创建[路由模型和三个分层模型](python-models.md#route-questions-by-difficulty)。

## 创建提供商

提供商辅助函数位于 `agent_inside.providers`。

| 调用 | 必要输入 | 返回值 |
| --- | --- | --- |
| `create_openai(client)` | 异步 OpenAI 客户端 | 接收模型 ID 并返回聊天适配器的工厂函数。 |
| `create_google(client)` | 异步 Google 客户端 | 接收模型 ID 并返回聊天适配器的工厂函数。 |
| `chat(create, model=...)` | Chat Completions 可调用对象和模型 ID | 聊天适配器。 |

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

逐个检查端点是否支持函数调用、文件格式、用量报告和取消请求。带类型的答复还需要支持 JSON Schema。专用路由模型只需具备文本生成能力，即可用 JSON 返回层级和置信度。

[传输测试](../../test/providers.py)使用官方 SDK 和本地响应。

## 自定义提供商

### 无需 API 密钥即可试用提供商

此示例在本地回答一个固定问题。

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### 实现 `generate`

对于自定义提供商，`Agent.run()` 和 `Agent.stream()` 都会调用 `generate`。通过 `stream()` 可以跟踪进度并等待最终答复。智能体会忽略自定义提供商的 `generate_stream` 方法。要流式传输草稿文本，请使用内置适配器和支持流式传输的端点。

| 参数 | 含义 |
| --- | --- |
| `question` | 当前用户消息或内部请求中待处理的文本。 |
| `system` | 本次调用的指令。 |
| `history` | 按顺序排列的对话和工具结果。 |
| `files` | 可选的[附件](../python/agent.md#attach-images-and-pdfs)。 |
| `tools` | 每个可用工具都有 `description` 和 `inputSchema`。只有读取工具包含 `outputSchema`。 |
| `output` | 可选的答复模式。 |

对话条目可能包含 `previousReads`，其中列出了之前的 `call` 和 `result` 对。请将它们与原问题一起保留，并与当前依据分开。

请转发收到的指令、问题、历史和文件。只向模型提供传入的工具。请勿在模型请求中包含应用的私有数据。

将答复和本次调用消耗的 token 总数成对返回。用量未知时使用 `None`。

| 响应 | 示例 |
| --- | --- |
| 文本 | `{"text": "We close at 8 PM."}` |
| 工具调用提案 | `{"calls": [{"name": "tables", "args": {"guests": 4}}]}` |
| 分类 | `{"text": '{"tier":"routine","confidence":0.9}'}` |

对于带类型的答复，请将符合 `output` 模式的 JSON 放入 `text`。分类时，按照 `system` 的指令在 `text` 中返回层级和置信度。

通过 `result.usage` 查看已报告的 token 用量明细。如果无法获取用量，设有预算的轮次就不能再调用模型。请让任务取消信号通过异步客户端传播。参阅[模拟提供商测试用例](../../test/model.py)。
