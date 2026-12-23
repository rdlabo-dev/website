---
title: "智能体 · Python"
sourceRevision: 93bdf91b27ccb26de1c9a982ee2ce567be98533655d0ed3e4e749a208cd89459
---

智能体让模型能够调用你的工具。在这里，模型从问题中提取用餐人数，`tables` 则提供可用时段。

## Agent()

在服务器上设置 `OPENAI_API_KEY`。运行此示例会发出付费请求。

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

将代码保存为 `chat.py`，在 Python 3.12 或更高版本中运行 `python chat.py`。回答应包括 19:00 和 20:00。

| 选项 | 使用场景 |
| --- | --- |
| `model` | 聊天时必需。表单直接调用变更操作。 |
| `tools` | 经装饰器处理的函数列表。只提供该智能体需要的操作。 |
| `reviewer` | 默认由聊天模型审核调用。可以[选择其他模型](models.md#choose-a-separate-reviewer)。 |
| `version` | 标识已存储的契约。变更操作必须提供此项。 |

<a id="async-run"></a>

## async agent.run()

检查 `result.status` 以决定应用的下一步操作。

| 状态 | 处理方式 |
| --- | --- |
| `completed` | 读取 `result.output` 获取答复或带类型的答案。 |
| `pending` | 显示方案并征求决定，条款变化后也要再次询问。 |
| `executed` | 显示 `output` 中的公开确认信息并重新加载记录。 |
| `rejected` | 用户已拒绝方案。保持记录不变。 |
| `not_executed` | 服务已确认没有写入。提出变更前先刷新数据。 |
| `outcome_unknown` | 重试前请[核实原始回执](../guides/recovery.md#verify-the-receipt)。 |

对可能失败的调用使用 `try/except`。线程冲突、预算耗尽、达到步数上限或最终答复无效都会引发标准的 `RuntimeError` 异常。详情请查看[轮次日志](../guides/context.md#observing-calls)。应用异常会向上传播。若答复丢失，请先恢复线程再尝试其他写入。

<a id="thread"></a>

## 追问

传入 `storage` 即可保存对话，包括只读轮次。开始对话时省略 `thread_id`。追问时，传入 `thread_id` 中返回的 UUID。每次调用都要将存储范围限定为已通过身份验证的用户和对应资源。只有工具和上下文也遵守该范围时，共享智能体才是安全的。

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

如果只有一轮只读操作，请省略 `storage`。如果应用自行管理历史记录，可以将问答对作为 `prior` 传入。这些问答对仅供首轮使用。使用存储时，SDK 会保存新问题和答复，不会将传入的问答对复制到线程中。使用 `thread_id` 追问时会读取线程自身的历史记录，不能传入 `prior`。

## 审批与恢复

执行[变更操作](approval.md#define-an-action)时，每次请求都要传入获授权的上下文和存储。显示完整预览，然后将用户明确做出的决定与其看到的 ID 一并发送。若答复丢失，请用 `agent.restore` 读取最近保存的状态。

```python
result = await agent.run(message, context=context, storage=storage)
if result.status == "pending":
    approved = await confirm_in_app(result)
    return await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

使用 `agent.run(question, thread_id=thread_id, context=context, storage=storage)` 追问，使用 `await agent.restore(thread_id, context=context, storage=storage)` 恢复。

如果结果不确定，请[核实原始回执](../guides/recovery.md#verify-the-receipt)。

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context, storage=storage)` 处理 ASGI 请求。聊天、审批和恢复共用一个 [HTTP 端点](../guides/http.md)。决策和恢复不会调用模型。

[Python 参考](../reference/python.md#agent) · [上下文与历史记录](../guides/context.md) · [文件与带类型的回复](inputs.md)
