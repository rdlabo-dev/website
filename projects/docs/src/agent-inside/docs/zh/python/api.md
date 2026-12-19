---
title: "Python Agent API"
sourceRevision: 0080293febec8005b16fd6ddc8f55d19016a97f1b9d6c958a3fd89857f33f663
---

可运行的示例请参阅 [查询空桌](README.md#ask-about-a-table)。查看 [自动生成的 API 索引](reference.md)，了解所有公开导入项。

## Agent

```python
from agent_inside import Agent

agent = Agent(model, tools=(),
              approve=None, contract_version=None)
```

只有 `model` 可以按位置传入。传入 [Chat Completions 模型](providers/README.md) 或 [自定义提供方](providers/README.md#implement-the-provider)。提供方的 `review` 方法会审核提案。`Agent(None)` 可以在不推理的情况下恢复日志，需要生成时抛出 `TypeError`。

- `tools` 统一注册 [读取函数](tools.md)、写入操作和草稿。将每项绑定到调用者有权访问的服务。
- 在 `@tool` 上设置 `enabled`。谓词接收私有上下文，可同步或异步执行。只有返回字面值 `True` 才会公开该工具并允许调用。请在处理程序中检查对具体记录的访问权限。
- 普通函数用于读取。用 `@tool(kind=ToolKind.ACTION)` 标记写入，用 `@tool(kind=ToolKind.PROPOSAL)` 标记 [草稿](tools.md#draft-a-change)。每个名称必须唯一。
- `agent.threads(store)` 返回新智能体，用于由宿主加锁的 [持久化线程](conversations.md#recover-after-a-restart)。
- 执行无版本的写入要求 `approve(name, args)` 返回 `True`。
- 若将 `contract_version` 设为非空字符串，每项操作都接收仅限关键字传递的 `expected_version`。请使用 [`approve(pending)` 和日志](confirmation.md) 核对确切的预览。

## Agent.run

```python
result = await agent.run(question, context=None, instructions=None, output=None,
                         max_steps=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

以文本形式传入问题。其余参数都必须按关键字传入。

| 选项 | 用途 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `context` | 宿主为本次运行提供的服务。工具、预览或审批回调通过仅限关键字传递的 `context` 参数接收此值。 |
| `instructions` | 仅用于本轮生成和审核的可信文本。请将私有服务保留在 `context` 中。 |
| `output` | 模型最终回答的[公开结果类型](tools.md#validate-a-read-result)。 |
| `prior` | 提供本次对话中先前的 `(question, answer)` 对。 |
| `max_steps`, `max_tokens`, `max_parallel_reads` | 限制步数、token 用量和并发读取数。统计 token 需要能计量用量的提供方。 |
| `steering` | 在运行中提供更正。参见 [绑定协议](../../runtime/README.md#use-the-installed-python-wheel)。 |
| `operation`, `journal` | 复用同一操作 ID 和日志以 [恢复丢失的响应](../../runtime/README.md#recover-a-lost-write-response)。 |
| `budget` | 通过 [应用账户](../../runtime/README.md#reserve-and-settle-a-private-test-account) 预留和结算费用。 |
| `on_event`, `run_id` | 观察进度并关联事件。运行 ID 标识一次调用。恢复写入时请使用 `operation`。 |

每轮默认允许五次生成尝试，包括草稿、更正和传输重试。设置 `max_steps=0` 可跳过模型调用，已保存的审批仍可恢复。上限为 `2**32 - 1`。

## 并行读取

模型每步默认允许一次读取。如果依赖之前默认的两次读取，请向 `agent.run()` 传入 `max_parallel_reads=2`。使用不超过 `2**53 - 1` 的正整数，选择服务可以承受的上限。仅独立的读取操作可以并行执行。运行时在调度前检查整个批次。超限的批次消耗一步，但不执行任何操作。

## 结构化回答

```python
from typing import TypedDict

class StockCard(TypedDict):
    sku: str
    available: int

async def inventory_card(agent, shop):
    result = await agent.run("How many red bottles?", context=shop, output=StockCard)
    return result.output
```

模型收到 JSON 格式要求。如果 JSON 无效或与模式不符，系统会使用剩余步数和 token 额度，在审核前要求模型修正。额度耗尽时请检查 `finish_reason`。无效回答不会进入历史记录。如果之前通过捕获 `ValueError` 重试格式错误的回答，请移除该重试循环。回答成功时，`text` 保留 JSON，`output` 保存解析值。审批中断和应用写入回执没有结构化模型回答。请检查结束原因。仅验证结构并不能证实业务事实。

使用[线程](conversations.md)将已完成的回答带入后续轮次。

## Agent.run_streamed

使用 `async for event in agent.run_streamed(question, **options)` 迭代。除 `on_event` 外，选项与 `run` 相同。仅 `run.completed` 携带最终的 `event["result"]`。关闭迭代器会取消未完成的工作。参见 [进度示例](providers/README.md#progress-and-independent-review)。

## Agent.handle

安装 Starlette 后，在已验证身份的 POST 路由中返回 `await agent.handle(request, context=shop)`。发送仅包含一个 `message` 字符串的 JSON 对象。适配器会拒绝超过 1 MiB 的请求体和多余字段。用 `Accept: text/event-stream` 选择 SSE。只有最终事件包含回答。

要获得带类型的结果，请传入 `output` 和同步的 `serialize` 函数，选择要公开的字典。[库存示例](../../examples/python/screen.py) 展示了两种格式下相同的库存卡片。渲染草稿时，仅在全部参数都可公开时传入 `serialize_proposal=lambda draft: draft["args"]`，否则请逐个选择字段。默认情况下草稿值不会离开服务器。宿主负责身份验证、限流和应用特有的请求解析。对于自定义请求体，请直接使用 `run` 或 `run_streamed`。

## 结果

显示 `result.text` 前请检查 `result.status`。待确认时，状态为 `interrupted`，`finish_reason` 为 `confirmation_required`。失败时检查 `finish_reason`、`error_code` 和 `retry_after_ms`。使用 `run_id` 将结果与进度事件关联起来。

从 `result.usage` 读取 `input_tokens`、`output_tokens`、`total_tokens` 和 `cost`。`result.usage.calls` 的每项记录包含阶段、token 数以及已知的美元费用（十进制字符串）。`result.trace` 包含按顺序排列的运行时事件。请将这些数据保留在服务器端。缺失值（`None`）表示数额未知。
