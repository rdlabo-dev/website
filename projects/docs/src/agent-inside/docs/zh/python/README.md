---
title: "Python 快速入门"
sourceRevision: cfef100b9ba2f6a62659285da1efa0a668f967b68b19b8660581a4a90ba9cf37
---

计算四人晚餐的价格，然后在聊天或 MCP 中复用 `total`。

## 封装自己的函数

预编译的 wheel 包支持以下平台上的标准 CPython 3.12 及更高版本：使用 glibc 2.17 或更高版本的 Linux（x86-64 和 arm64）、macOS arm64 和 Windows x86-64。请使用虚拟环境。将代码保存为 `lookup.py`，然后运行 `python lookup.py`。

```sh
python -m pip install agent-inside==0.3.0
```

```python
from agent_inside import tool

@tool()
def total(guests: int) -> int:
    """Dinner price in yen"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return guests * 5000

print(total(4))
```

程序会输出 **20000**。应用无需模型即可调用这个[读取工具](../concepts/tools.md)。

## 在聊天中提问

使用模拟模型[在 Playground 中试用聊天](https://docs.rdlabo.dev/projects/agent-inside/playground/)，无需 API 密钥。

要让付费模型使用这个查询功能，请在服务器上设置 `OPENAI_API_KEY`，并将以下示例追加到查询文件中。

`python -m pip install openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"), tools=[total])
        reply = await agent.run("What would dinner for four cost in yen?")
        if reply.finish_reason != "completed":
            raise RuntimeError(reply.finish_reason)
        print(reply.text)

asyncio.run(main())
```

再次运行文件。回答应给出 20,000 日元的报价，具体措辞由模型决定。如果需要追问，请先使用 `thread = agent.thread()`，然后每轮都调用 `await thread.run(question)`。参见[智能体循环的工作原理](../concepts/agent-loop.md)。请在客户端上下文管理器的代码块内执行这些调用。要跨请求重新打开线程，请[使用共享存储](../concepts/agent-loop.md#choose-a-conversation-lifetime)。

## 通过 MCP 公开同一个查询

从[最初的查询](#wrap-your-own-function)开始，省略聊天代码块，以免加载服务器时触发付费模型调用。对于这个公开价格，请将 `@tool()` 改为 `@tool(enabled=True)`。私有工具必须检查经过身份验证的调用者的权限。将服务器配置追加到查询文件中。

`python -m pip install "agent-inside[mcp]==0.3.0"`

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("dinner", version="1", tools=[total], allowed_hosts=["example.org"])
```

将 `example.org` 替换为自己的主机名，并将 `app` 挂载为 ASGI 应用。处理端点请求前，请先[验证请求身份](mcp.md)。MCP 客户端可以用 `{"guests": 4}` 调用 `total`，得到 20,000 日元的结果。

## 审批与恢复变更

从[预订工具](../../test/booking.py)开始，了解如何[预览变更、请求审批和恢复丢失的回复](drafts.md#from-a-question-to-a-confirmed-change)。请用服务回执确认写入。

## 使用现有服务器

将 `agent.handle` 挂载为处理 HTTP 请求的 ASGI 处理程序。对于私有工具，每次请求都要传入已登录用户的上下文。JSON 和流式响应请参见 [ASGI 示例](../../test/app_http.py)。

通过 POST 发送 JSON。若要接收进度事件，请请求 `text/event-stream`。处理程序根据 `Accept` 中的权重选择格式，默认为 JSON。若两种格式都不可接受，则在运行智能体前返回 406。

## 复用 Python 类型

在返回类型注解中声明公开结果。[预订示例](../../test/booking.py)使用 `TypedDict` 定义回执。宿主的 `context` 应是仅限关键字传递的参数，以免出现在模型参数中。

## 后续步骤

- [在现有表单中起草、编辑和审批变更](drafts.md)
- [模型连接、文件和带类型的回复](models.md)
- [保护 MCP 端点并审批变更](mcp.md)
- [分页浏览结果并了解对话限制](../../BUILD.md#paging-and-conversation-limits)
- [通过 HTTP 提供聊天服务](../../BUILD.md#app-http-endpoint)
- [与上一版 SDK 的差异](migration.md)
