---
title: "快速入门（Python）"
sourceRevision: d597c1013a908119ada6bbb2f8af78af5f259febd5a04d1fc330a47f6e322b03
---

只需定义一次 `tables` 来回答“今晚有四人桌吗？”，就能在应用、聊天和 MCP 中使用。

## 安装

安装 Agent Inside。

```sh id=quickstart-install-core
python -m pip install agent-inside
```

## 定义工具

用 `@tool` 定义 `tables` 函数，根据人数返回今晚的可用时段。

```python id=quickstart-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

## 使用工具
### 1. 直接调用工具

调用 `tables` 查询四人桌的可用时间。

```python id=quickstart-call-tables
times = tables(4, storage=storage)
print(", ".join(times))  # 19:00, 20:00
```

### 2. 在聊天中使用工具

将 OpenAI 模型和 `tables` 传给 `Agent`，即可在聊天中提出相同问题。提供商可能对模型调用收费。

```sh id=quickstart-install-openai
python -m pip install openai
```

[创建 OpenAI API 密钥](https://platform.openai.com/api-keys)并设置环境变量 `OPENAI_API_KEY`。

```sh
export OPENAI_API_KEY='your-api-key'
```

`AsyncOpenAI` 客户端会自动从此变量读取密钥。

```python id=quickstart-chat
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)

if __name__ == "__main__":
    asyncio.run(main())
```

答复示例

> 19:00 和 20:00 有空桌。

### 3. 通过 MCP 公开工具

将 `tables` 传给 `create_mcp_server()`，让支持 MCP 的外部 AI 应用查询余位。服务器无需模型或 API 密钥。

```sh id=quickstart-install-mcp
python -m pip install "agent-inside[mcp]" uvicorn
```

```python id=quickstart-mcp-server
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

将 `tables` 和 `app` 保存在 `restaurant.py` 中并运行 `python -m uvicorn restaurant:app`。[从 MCP 客户端调用工具](../examples/python-mcp.md#call-the-tool)，地址为 `http://127.0.0.1:8000/mcp`，确认四人查询返回 `19:00` 和 `20:00`。

## 小结

应用、聊天智能体和 MCP 服务器调用同一个 `tables` 函数。余位规则改变时，只需在一处更新。

### 延伸阅读

| 目标 | 指南 |
| --- | --- |
| 复用现有函数并按用户控制访问 | [工具](tools.md) |
| 为应用添加 AI 聊天 | [智能体](agent.md) |
| 在数据库中保存对话历史和执行状态 | [存储](storage.md) |
| 在运行工具前请求审批 | [审批](approval.md) |
| 控制 MCP 服务器的访问权限 | [MCP 身份验证与授权](authorization.md) |
