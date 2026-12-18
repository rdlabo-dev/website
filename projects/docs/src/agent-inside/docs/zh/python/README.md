---
title: Python
sourceRevision: b5741c6bf44e1b8aa8365f7e140738169c326873f4f02be7e87d86297ceab98e
---

询问“今晚有四人桌吗？”时，模型会调用 Python 函数。类型提示描述输入，文档字符串说明何时调用。

[试用 Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，选择 **Python** 和 **Mock model**。选择 **5 guests** 后，您会看到只剩晚上 8 点的时段可用。无需安装，也无需 API 密钥。

## 查询空位

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# 安装 Rust 后在仓库根目录执行
python -m pip install './sdk/python[chat]'
```

在服务器上设置 `OPENROUTER_API_KEY` 和 `OPENROUTER_MODEL`。选择支持强制指定函数和 `parallel_tool_calls` 的模型。**生成和审核都会产生费用。**

保存文件: `first.py` → `python first.py`

```python
import asyncio
import os
from agent_inside import Agent
from agent_inside.providers import openai_compatible

def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    if guests > 6:
        return []
    return ["7 pm", "8 pm"] if guests <= 4 else ["8 pm"]

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
agent = Agent(model=model, tools=[tables])

async def main():
    thread = agent.start_thread()
    for question in ("A table for four tonight?", "For six?"):
        result = await thread.run(question)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)

asyncio.run(main())
```

四人可选 19 点或 20 点，六人只有 20 点。措辞可能不同。将 `guests <= 4` 改为 `guests <= 6` 后，两组可选的时间相同。

第二个问题会用到[线程](conversations.md)中的首次问答。

再问“明天六人呢？”。确认回答说明只知道今晚的空位，不对明天的情况作出判断。[审核流程](../architecture.md#the-turn-loop)

## 集成到应用

改用[按调用者权限限定范围的查询](tools.md)，隔离每位顾客的[对话](conversations.md)，通过 [MCP](mcp.md) 向外部助手提供查询。查询不会保留座位。修改预订时需请求[批准](confirmation.md)。

如需在界面中展示，请通过 JSON 或 SSE [返回带类型的结果](api.md#agenthandle)。
