---
title: "智能体（Python）"
sourceRevision: c538127dfe62ae44381503f86c8a3a16f08f643721a0c9d32d528e4c178d911b
---

Agent Inside 内置 [Agent Harness](../concepts/agent-loop.md)。

Agent Harness 协调模型和工具处理请求。以“今晚有四人桌吗？”为例。

1. 智能体将用户消息和可用工具的定义发送给模型。
2. 模型选择余位查询工具 `tables`，并提出参数 `guests=4`。
3. 智能体验证参数并检查拟议调用是否符合请求。它执行 `tables`，将结果 `['19:00', '20:00']` 发回模型。
4. 模型根据结果回答“19:00 和 20:00 有空桌。”

如果模型需要其他工具，智能体会重复此过程。询问模型下一步做什么，再执行它选中的工具，这就是智能体循环。

Agent Inside 负责执行循环。将模型和 [`tables` 工具](README.md#define-a-tool)传给 `Agent`。

```python id=agent-create-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[tables])
```

在应用的异步处理程序中运行使用 `await` 的示例。完成后用 `await client.close()` 关闭客户端。本指南介绍如何配置 `Agent`、运行智能体并继续对话。

## 配置智能体

| 参数 | 用途 | 本例 |
| --- | --- | --- |
| `model` | 提出工具调用并将结果转为答复 | 使用 `create_openai()` 提供的模型 |
| `tools` | 注册智能体可调用的工具 | 注册 `tables` 查询余位 |
| `limits` | [限制每个问题的步数](#limit-steps-per-question) | 保留默认的 5 步 |
| `reviewer` | 选择对照用户请求审核提案的模型 | 省略，使用同一模型生成和审核提案 |
| `version` | 恢复已保存的操作时检查工具契约是否仍匹配 | 查询时省略，[修改预订](approval.md#request-approval-in-chat)时设置 |
| `logger` | 记录模型和工具调用 | 按需[启用日志](#log-calls-and-token-usage) |

## 运行智能体

用户每次发送消息时调用 `agent.run()`。要继续对话，传入上次结果中的 `thread_id`。

假设用户查完四人桌后，又有两位朋友加入。

> 用户 — 今晚有四人桌吗？
>
> 智能体 — 19:00 和 20:00 有空桌。
>
> 用户 — 六个人呢？
>
> 智能体 — 20:00 有六人桌。

用代码表示这段对话如下。

```python id=agent-conversation
messages = ["Can you seat four tonight?", "What about six?"]
thread_id: str | None = None

for message in messages:
    reply = await agent.run(message, storage=storage, thread_id=thread_id)
    thread_id = reply.thread_id
    if reply.status == "completed":
        print(reply.output)
```

一个线程代表一段对话。首次调用时 `thread_id` 为 `None`，SDK 创建线程。第二次调用使用首次答复的 ID。这样模型就能根据上下文把“六个人呢？”理解为询问今晚的余位。

`for` 循环模拟用户发送消息。在聊天应用中，每次收到消息时执行循环体。

用户发送消息时一轮开始，智能体答复时结束。这段对话有一个线程、两个轮次，每轮都执行上述智能体循环。

| `agent.run()` 的参数 | 值 |
| --- | --- |
| `storage` | 两次调用使用同一对话存储 |
| `thread_id` | 首次调用为 `None`，之后使用首次答复中的线程 ID |

### 跟踪智能体循环

调用 `agent.stream()` 跟踪问题在智能体循环中的处理过程。事件流会报告进度，还能在模型撰写答复时向用户展示草稿。

```diff id=agent-progress
-     reply = await agent.run(message, storage=storage, thread_id=thread_id)
+     streamed = agent.stream(message, storage=storage, thread_id=thread_id)
+     draft = ""
+     async for event in streamed.stream:
+         if event["type"] == "progress":
+             print(message, event["stage"], event.get("description", ""))
+             continue
+         draft = "" if event["type"] == "reset" else draft + event["text"]
+         print(draft)
+     reply = await streamed.result
```

将每个 `text` 片段追加到草稿。如果模型写完开场白后开始调用工具，`reset` 会清空草稿。本轮结束时用最终结果替换草稿，失败时丢弃草稿。

对于“六个人呢？”，一次 `tables` 调用产生以下序列。

| 阶段 | 智能体的操作 |
| --- | --- |
| `generate` | 向模型发送问题和可用工具，询问下一步 |
| `tool` | 流式传输或构建所选工具调用 |
| `review` | 检查拟议操作是否符合用户要求 |
| `read` | 调用 `tables` 查询余位 |
| `generate` | 将结果发送给模型并请求答复 |

在第一个 `generate` 阶段，模型提议调用 `tables` 并传入 `guests=6`。在第二个阶段，它将 `['20:00']` 转为答复。

若在流结束前停止消费事件，请调用 `await streamed.close()`。它会取消本轮并等待清理完成。与 TypeScript 不同，跳出 `async for` 不会关闭仍被引用的 Python 流迭代器，因此提前退出时请使用 `close()`。

### 获取对话

用户重新打开聊天时，调用 `agent.restore()` 获取[聊天历史](../reference/python-storage.md#what-restore-returns)。

```python id=agent-restore
if thread_id:
    saved = await agent.restore(thread_id, storage=storage)
    for message in saved.history:
        speaker = "User" if message["role"] == "user" else "Agent"
        print(speaker, message["content"])
```

`history` 字段按时间顺序包含问题和答复。用 `role` 决定显示哪一方的聊天气泡，用 `content` 填充文本。

`agent.restore()` 方法不调用模型或工具。显示的时间反映提问时的余位情况。

要继续聊天，将相同的存储和线程 ID 传给 `agent.run()`。历史记录会自动加载。

### 让模型选择工具

让同一聊天回答“预订 B42 是几个人？”。定义 `get_booking` 来查询已登录用户自己的预订。本例中用户 U1 预订了两人桌，编号为 B42。

模型从问题中提取预订 ID。应用通过 `context` 将已验证用户的 ID 和权限传给工具。

```python id=agent-get-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")

from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

注册 `tables` 和 `get_booking`，然后询问预订人数。

```python id=agent-booking-agent
booking_agent = Agent(model, tools=[tables, get_booking])
booking_reply = await booking_agent.run("How many guests are on booking B42?", context=context, storage=storage)
if booking_reply.status == "completed":
    print(booking_reply.output)
```

智能体回答“预订 B42 是两个人。”用同一智能体尝试前面的余位问题，模型会根据问题提出不同的调用。

| 用户问题 | 拟用工具 | 参数 |
| --- | --- | --- |
| 今晚有四人桌吗？ | `tables` | `guests=4` |
| 六个人呢？ | `tables` | `guests=6` |
| 预订 B42 是几个人？ | `get_booking` | `booking_id="B42"` |

应用无需解析每个问题再将其分派给函数。

## 扩展智能体

假设用户在预订界面选择了四人。工具应始终使用四人，还是由模型根据该选择理解问题？

| 参数 | 用途 | 预订界面示例 |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | 给工具传入应用确定的值 | 严格按四人查询余位 |
| `instructions` | 指导模型如何决策 | 以选定人数作为变更基准 |
| [`time_zone`](../reference/context.md#local-time) | 向模型提供当地日期、时间和星期 | 按门店所在时区理解“明天” |
| `ephemeral` | 给模型提供本次问题的信息 | 根据已选四人理解“再来两个人呢？” |

### 向模型提供指令

用 `instructions` 指定模型要遵循的规则。例如，告诉它人数不明确时如何处理。

```python id=agent-instructions
instructions = (
    "Use the party size selected on the booking screen as the starting point for changes. "
    "If the party size is unclear, ask the user."
)
answer = await agent.run("What time can you seat us tonight?", storage=storage, instructions=instructions)
if answer.status == "completed":
    print(answer.output)
```

> 一共几位？

问题未说明人数，模型也没看到界面上的选择，因此会追问。

### 向模型提供应用信息

用户选择四人后询问“如果再来两个人，今晚几点有桌？”。通过 `ephemeral` 传入当前选择，让模型算出人数。

```python id=agent-ephemeral
selected = await agent.run(
    "What time can you seat us tonight if two more join us?",
    storage=storage, instructions=instructions, ephemeral={"guests": 4},
)
if selected.status == "completed":
    print(selected.output)
```

> 20:00 有六人桌。

模型在选定的四人基础上加两人，提议调用 `tables` 并传入 `guests=6`。预订界面仍显示四人。

若必须严格按界面确认的人数查询，请将该人数放入 `context`，在工具内读取。

SDK 不会将 `context` 直接发给模型。应用确定的值用 `context` 传入，本轮需要模型解读的信息用 `ephemeral` 传入。若下个问题仍需要当前选择，请重新发送。

### 附加图片和 PDF

将照片与餐厅菜单比对，找出菜名。将照片和菜单 PDF 一起放入 `files`，调用 `agent.run()` 时传入。

在应用中验证文件类型和大小。确保模型和审核器均[支持这些格式](../reference/python-inputs.md#check-file-support-before-sending)。

`photo_bytes` 和 `menu_pdf` 都包含原始文件数据，类型是 Python 的 `bytes`。

```python id=agent-attachments
from agent_inside import Attachment

files: list[Attachment] = [
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
]
match = await agent.run("Which menu item matches the photo?", storage=storage, files=files)
if match.status == "completed":
    print(match.output)
```

> 图中的菜与菜单上的玛格丽特披萨相符。

线程不保存附件。要再次询问照片内容，请在下个问题中重新附上照片。

### 获取带类型的答复

要将菜名填入选择字段，请在 `output` 中指定模式。随后可直接从结果中读取菜名。修改上次调用，使 `dish_name` 在没有匹配时可为 `None`。

```python id=agent-structured-output
from pydantic import BaseModel, ConfigDict

class MenuMatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dish_name: str | None

dish = await agent.run(
    "Which menu item matches the photo? Return null for the name if none match.",
    files=files, output=MenuMatch, storage=storage,
)
if dish.status == "completed" and isinstance(dish.output, MenuMatch):
    print(dish.output.dish_name or "No match")
```

匹配时可能看到 `Margherita`。没有附件的纯文本问题也能使用 `output`。

## 为任务选择模型

以下设置均可选。从本指南开头的余位查询智能体入手。用 `model` 切换提供商，用 `reviewer` 指定其他模型审核提案。

### 切换提供商

保留 `tables` 的注册并更换模型。要使用 Google，请安装 `google-genai` 并设置环境变量 `GEMINI_API_KEY`。

```python id=agent-provider
from google import genai
from agent_inside.providers import create_google

google_client = genai.Client().aio
gemini = create_google(google_client)("gemini-2.5-flash")
alternate = Agent(gemini, tools=[tables])
answer = await alternate.run("Can you seat four tonight?", storage=storage)
```

### 按难度路由问题

相比根据日程和预算安排晚餐，查询余位需要的规划更少。在 `model` 中配置三个层级，让智能体为每个问题选择模型，这称为路由。请注册[前例中的两个工具](#let-the-model-choose-between-tools)。

```python id=agent-routing
openai = create_openai(client)
routed = Agent({
    "routine": openai("gpt-4.1-nano"),
    "reasoning": openai("gpt-4.1-mini"),
    "advanced": openai("gpt-4.1"),
}, tools=[tables, get_booking])

await routed.run(
    "When can you seat us tonight if two more join booking B42?",
    context=context, storage=storage,
)
```

`routine` 模型（本例为 `gpt-4.1-nano`）负责判断每个问题的难度。分类时它只看到当前问题，看不到对话历史、附件和工具定义。

| 层级 | 典型任务 | 示例问题 |
| --- | --- | --- |
| `routine` | 查询单项事实 | 今晚有四人桌吗？ |
| `reasoning` | 比较结果或用首次结果进行二次查询 | 预订 B42 再加两个人，今晚几点有桌？ |
| `advanced` | 按多项约束规划 | 在预算内安排三天的晚餐，兼顾每个人的偏好。 |

假设分类器把第二个问题分配给 `reasoning`。

1. `gpt-4.1-mini` 提议 `get_booking`，智能体查询预订 B42 的人数。
2. 得知 B42 是两人预订后，同一模型提议调用 `tables` 并传入 `guests=4`。
3. 模型根据结果回答“19:00 或 20:00 有四人桌。”

如果提案需要修正，智能体可能在同一轮中升级模型。详细规则见[模型选择](../reference/python-models.md#how-the-sdk-selects-a-model)。

即使在同一线程中，智能体也会为每个新问题分类。额外的模型调用计入 [token 预算](#set-a-token-budget)。

### 选择审核器

路由切换答题模型时，审核器不变。此处由 `routine` 模型（`gpt-4.1-nano`）审核提案。可设置 `reviewer`（位于 `Agent` 上）覆盖此选择。

如果用户要求四人，模型却提议六人，审核器可以在执行前拒绝调用。用上文的 Google 模型 `gemini` 审核 OpenAI 的提案。最后一次审核后用 `await google_client.aclose()` 关闭客户端。

```python id=agent-reviewer
reviewed = Agent(model, reviewer=gemini, tools=[tables])
```

[提供商、路由和审核](../reference/python-models.md)

## 管理智能体运行

即使只查询一次余位，也可能分别调用模型来选择工具、审核提案和生成答复。先测量一个问题消耗的 token 数。

### 记录调用和 token 用量

在 `agent.run()` 执行完毕或等待流返回结果后读取 `result.usage`。`requests` 统计本轮模型调用次数，包括路由、压缩、审核和重试。例如，查询后进行审核并再次生成，共调用三次模型。执行工具本身不会增加调用次数。

分别检查 `usage.input_tokens`、`usage.output_tokens` 和 `usage.total_tokens`。如果某项计数缺失或无效，本轮对应字段为 `None`。部分提供商只报告总数。`restore` 等无需请求模型的调用会返回全零计数。SDK 不会在已保存的线程、HTTP 响应、服务器发送事件或 MCP 响应中包含用量。

将日志记录器传给 `Agent`，使用参数 `logger`。将日志级别设为 `DEBUG`，除整轮摘要外，还会捕获每次生成的 `generate` 事件。

```python id=agent-logger
import logging

logging.basicConfig()
logger = logging.getLogger("agent")
logger.setLevel(logging.DEBUG)
traced = Agent(model, tools=[tables], logger=logger)
await traced.run("Can you seat four tonight?", storage=storage)
```

假设首次生成使用了 320 个 token，整轮（包括审核和第二次生成）共使用 790 个。请从每条日志的 `agent_inside` 属性读取这些值。

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":790}]
```

`tokens` 字段统计一次模型调用的 token 数，`totalTokens` 字段涵盖整轮。

### 限制每个问题的步数

默认情况下，智能体处理每个问题最多可用 5 步。每一步中，模型可以回答或选择一个工具。如果经常需要[读取多页数据](../reference/context.md#pagination)，请在创建智能体时将 `limits["max_steps"]` 设为 1 到 255 之间的整数。

```python id=agent-step-limit
search = Agent(model, tools=[tables], limits={"max_steps": 10})
```

通过 `run()`、`stream()` 或 `handle()` 提问时，每个问题都重新计步。纠正一次会多用一步。审核、执行工具、模型路由、压缩历史和审批决定均不消耗步数。

如果最后一步完成了查询、重复了本轮已有结果的查询，或提出的工具调用被审核器拒绝，模型还有一次不使用工具作答的机会。它可以解释缺少哪些信息，或请用户澄清。即使上限为 1，查询空位、审核和回答也会产生三次模型请求。直接回答或提出变更无需额外生成。

如果智能体还需要下一步，SDK 会抛出 `reason` 为 `max_steps` 的 `AgentError`。所有请求仍受 token 预算限制，包括最终答复。

### 设置 token 预算

要为一个问题分配 4,000 个 token，请在调用时设置 `token_budget`，所用方法为 `agent.run()`。

```python id=agent-token-budget
limited = await agent.run("Can you seat four tonight?", storage=storage, token_budget=4000)
```

SDK 在每次调用模型前检查用量。若已用 3,900 个 token，下一次调用消耗 200 个，总数就达到 4,100。若还需要调用，SDK 会停止本轮并引发 `AgentError`，其中 `reason` 为 `limit`，`limit_reason` 为 `token_budget`。

### 设置超时时间

若智能体在 15 秒内未答复，停止查询并通知用户。

```python id=agent-timeout
import asyncio

try:
    async with asyncio.timeout(15):
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)
except TimeoutError:
    print("The request timed out.")
```

`asyncio.timeout()` 以秒为单位。在 `TimeoutError` 异常的捕获处理中，捕获位置应在 `async with` 块之外。

### 取消请求

允许用户在等待答复期间取消余位查询。

```python id=agent-cancel
import asyncio

pending = asyncio.create_task(agent.run("Can you seat four tonight?", storage=storage))

# When the user cancels
pending.cancel()
try:
    reply = await pending
    if reply.status == "completed":
        print(reply.output)
except asyncio.CancelledError:
    print("Availability check canceled.")
    raise
```

调用 `pending.cancel()` 请求取消。清理后，重新抛出 `asyncio.CancelledError` 异常，其来源为 `await pending`。

已开始的写入（如预订变更）仍可能完成。重试前请[核实原操作](approval.md#recover-when-no-response-arrives-after-approval)。

[在浏览器中添加取消按钮](../examples/http.md#add-a-cancel-button)

### 处理停止的轮次

若首次查询失败，模型可能缺少理解“六个人呢？”所需的上下文。修改 `for` 循环（见[运行智能体](#run-the-agent)），先检查本轮停止的原因再发送其他问题。

```python id=agent-errors
from agent_inside import AgentError

for message in messages:
    try:
        reply = await agent.run(message, storage=storage, thread_id=thread_id)
        thread_id = reply.thread_id
        if reply.status == "completed":
            print(reply.output)
    except AgentError as error:
        if error.reason == "thread_conflict" and thread_id:
            saved = await agent.restore(thread_id, storage=storage)
            print(saved.history)
        elif error.reason == "limit":
            print(error.limit_reason)
        else:
            raise
        break
```

| `reason`（位于 `AgentError`） | 应用应如何处理 |
| --- | --- |
| `thread_conflict` | 显示最新历史记录。若无法获取，请检查用户权限和线程 ID。 |
| `limit` | 若 `limit_reason` 为 `request_size`，缩短输入。对于 `token_budget`，调整预算前先查看用量。 |

两种情况都应避免自动重发相同问题。

## 小结

智能体现在可根据对话历史回答“六个人呢？”。若界面已选四人，“再来两个人呢？”也会触发同样的六人查询。两种情况都无需修改 `tables`。

还可以按难度路由问题并管理运行时间和 token 用量，工具无需改变。

要在服务器重启后继续对话，请参阅[存储](storage.md)。
