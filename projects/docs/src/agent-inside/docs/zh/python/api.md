---
title: "Python Agent API"
sourceRevision: cdf7d02809a5397b2a84f29dd19529a1e6d6d0cb5cfb80ef0df93f2035b748ba
---

先运行[查询空桌的示例](README.md#ask-about-a-table)。

## Agent

```python
from agent_inside import Agent

agent = Agent(model, reviewer=None, tools=(), actions=(), proposals=(),
              approve=None, contract_version=None, enabled=None, storage=None)
```

只有 `model` 可以按位置传入。请传入[Chat Completions 模型](providers/README.md)或[自定义提供商](providers/README.md#implement-the-provider)。默认由模型审核提案。若要使用另一提供商，请传入 `reviewer`。`Agent(None)` 无需推理就能从日志恢复；若需要生成内容，则会抛出 `TypeError`。

- 通过 `tools` 注册[读取函数](tools.md)。将各函数绑定到调用者有权使用的服务。
- `enabled(name, context)` 可同步或异步执行。只有返回字面值 `True` 才会公开该工具并允许调用。请在处理程序中检查对具体记录的访问权限。
- `actions` 注册写入操作，`proposals` 注册[草稿](tools.md#draft-a-change)。名称在所有集合中必须唯一。
- `storage` 支持由宿主加锁的[持久化线程](conversations.md#recover-after-a-restart)。
- 为了进行未版本化的写入操作，`approve(name, args)`必须返回`True`的值。
- 当 `contract_version` 设为非空字符串时，每个操作的 `expected_version` 参数都必须按关键字传入。通过 [`approve(pending)` 和操作日志](confirmation.md) 检查预览是否完全一致。

## authorized_tools

`authorized_tools(requirements, *, current, scopes)` 从可调用对象到非空权限列表的映射中选择函数。调用者当前的成员权限与凭据作用域都必须包含每一项所需权限。可将结果用于 `Agent(..., tools=...)` 或[MCP 服务器](mcp.md)。

## Agent.run

```python
result = await agent.run(question, context=None, output=None, max_steps=5, routing=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

请以文本形式提出您的问题。其他所有信息都只是作为关键词来使用而已。

| 选项 | 用途 |
| --- | --- |
| `context` | 宿主为本次运行提供的服务。工具、预览或审批回调通过仅限关键字传递的 `context` 参数接收此值。 |
| `output` | 模型最终回答的[公开结果类型](tools.md#validate-a-read-result)。 |
| `prior` | 从本次对话中提前提供 `(question, answer)` 对数据。 |
| `max_steps`, `max_tokens`, `max_parallel_reads` | 限制操作步骤、令牌的使用量以及同时进行的读取操作的数量。进行令牌管理时，需要使用有计量功能的服务来提供支持。 |
| `routing`, `steering` | 在运行过程中，可以配置模型的选择或提供相应的修正措施。详情请参阅[具有约束力的协议](../../runtime/README.md#use-the-installed-python-wheel)。 |
| `operation`, `journal` | 请重复使用相同的操作ID和日志到[恢复丢失的响应](../../runtime/README.md#recover-a-lost-write-response)。 |
| `budget` | 为[应用账户](../../runtime/README.md#reserve-and-settle-a-private-test-account)保留并结算相关费用。 |
| `on_event`, `run_id` | 观察进展，并将各种事件进行关联。运行ID用于标识某个具体的调用操作。在写入恢复时，可以使用`operation`来表示相关的操作。 |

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

## Agent.stream

使用 `async for event in agent.stream(question, **options)` 进行迭代。使用与 `run` 相同的选项，不过要去掉 `on_event`。只有 `run.completed` 会保留最终的 `event["result"]`。关闭迭代器会终止尚未完成的工作。请参阅 [进步的例子](providers/README.md#progress-and-independent-review) 中的说明。

## Agent.handle

安装 Starlette 后，在已验证身份的 POST 路由中返回 `await agent.handle(request, context=shop)`。发送仅包含一个 `message` 字符串的 JSON 对象。适配器会拒绝超过 1 MiB 的请求体和多余字段。用 `Accept: text/event-stream` 选择 SSE。只有最终事件包含回答。

要获得带类型的结果，请传入 `output` 和同步的 `serialize` 函数，选择要公开的字典。[库存示例](../../examples/python/screen.py)展示了两种格式下相同的库存卡片。渲染草稿时，仅在全部参数都可公开时传入 `serialize_proposal=lambda draft: draft["args"]`，否则请逐个选择字段。默认情况下草稿值不会离开服务器。宿主负责身份验证、限流和应用特有的请求解析。对于自定义请求体，请直接使用 `run` 或 `stream`。

## 结果

显示 `result.text` 前请检查 `result.status`。待确认时，状态为 `interrupted`，`finish_reason` 为 `confirmation_required`。失败时检查 `finish_reason`、`error_code` 和 `retry_after_ms`。使用 `run_id` 将结果与进度事件关联起来。

从 `result.usage` 读取 `input_tokens`、`output_tokens`、`total_tokens` 和 `cost`。`result.usage.calls` 的每项记录包含阶段、token 数以及已知的美元费用（十进制字符串）。`result.trace` 包含按顺序排列的运行时事件。请将这些数据保留在服务器端。缺失值（`None`）表示数额未知。
