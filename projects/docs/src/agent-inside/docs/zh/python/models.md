---
title: "模型与结构化输出"
sourceRevision: 389830caf3dd45e5fc608fc88312c5e487d3ea7bdad7d540a96313fd289e5a53
---

默认情况下，模型还会审核提议的调用。使用工具时请选择支持函数调用的模型。此示例使用服务器上的 `OPENAI_API_KEY`。调用 `run` 会产生模型使用费用。

`python -m pip install agent-inside==0.3.0 openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        model = openai("gpt-4.1")
        agent = Agent(model)
        reply = await agent.run('Translate "dinner" into Japanese.')
        if reply.finish_reason == "completed":
            print(reply.text)

asyncio.run(main())
```

运行[智能体](agent.md)和线程时可以传入相同的选项。请使用异步处理程序，并保持客户端处于打开状态。

## 发送图片

从应用中提供 JPEG 字节数据。请选择支持图片输入的模型。

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## 请求带类型的回复

通过 `output` 指定模型最终回复的格式。工具的结果模式则描述服务数据。为提高兼容性，请使用只含必填字段、不允许额外属性的对象。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

同一次调用可以同时使用 `files` 和 `output`。使用输出前请检查是否发生中断。回执来自服务，不会触发再次生成。若带类型的回答无效，在剩余预算内可以仅针对回答重试一次。无效回答不会保存。即使 JSON 格式有效，也可能包含不准确的事实。

## 发送多个文件

可以按顺序一起传入图片、音频和文档。每个文件用一对 MIME 类型和字节数据表示。

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。Chat Completions 适配器支持发送图片、WAV、MP3 和 PDF。Google 适配器以嵌入方式发送字节数据。提供方的限制仍然适用。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

## 更换连接

在智能体的整个生命周期内保持提供方客户端处于打开状态。

| 提供方 | 连接方式 |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | [兼容端点](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | 使用 `create_google(client)` 提供的 `google(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 使用已配置的 Chat Completions 客户端 |
| Workers AI | [Workers AI 账户端点](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` 使用 Chat Completions。对于兼容端点，请先配置客户端的基础 URL 和 API 密钥。要使用 LiteLLM 的 `acompletion` 等独立可调用对象，请从 `agent_inside.providers` 导入 `chat`。

支持的功能因模型和端点而异。[传输测试](../../test/providers.py)使用官方 SDK 和本地响应。

## 为单轮对话提供应用信息

将私有服务与权限保存在 `context` 中。要让模型了解当前选中的内容，请只传入它需要的公开字段。

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

| 需求 | 提供的参数 |
| --- | --- |
| 向模型提供可信规则 | `instructions`，例如 `"Quote in JPY"` |
| 共享本次请求的数据 | `ephemeral`，例如当前场所的信息 |
| 向 `agent.run()` 传入已有对话 | `prior`，按顺序排列的问答对，例如 `[["Dinner?", "How many guests?"]]` |

包括 `instructions` 在内的指导信息序列化后不能超过 64 KiB。界面数据和之前的对话合计不能超过 16 KiB。添加附件之前，包含工具定义的完整模型请求也不能超过 64 KiB。生成和审核环节都能看到这些内容。存储不会将这些字段复制到历史记录中，但回复和提案可能会重复其中的内容。线程和 HTTP 使用各自的历史记录。在服务器调用 `handle` 时设置 `instructions` 和 `ephemeral`。客户端无法通过请求体设置它们。

## 选择独立的审核模型

保留现有的 `model` 和 `tools`，将第二个模型作为 `reviewer` 传入。两个模型共用本轮预算。审核模型可以看到传入参数的说明。对于涉及多个工具的查询，还能看到其他获授权读取工具的名称和字段名。变更仍需人工审批。使用 Google 时请安装 `google-genai`。

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

审核文本时可以使用专用决策模型。智能体负责提出问题并核对回答。运行智能体期间，请保持客户端上下文处于打开状态。

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

对于兼容 OpenAI 的 Decisions 端点（包括 Vercel AI Gateway），请使用 `openai.decision_model(id)`。使用异步客户端以支持取消。如果审核未完成或被拒绝，本轮会停止，不会切换模型。

选择题判定服务无法审核附件。如果有任何可见工具，且该服务只支持文本，SDK 会在生成前拒绝文件输入。没有工具时，附带文件的提问仍可正常使用。请改用支持所有输入格式的审核模型。自定义连接需要实现 `generate` 和 `review`。参见[模型测试](../../test/model.py)。
