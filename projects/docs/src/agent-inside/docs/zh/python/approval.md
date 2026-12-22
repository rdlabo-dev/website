---
title: "Python 预览与审批"
sourceRevision: cce93ab07bc0e7ed1edd01041dc59f7a5a1fbdd12f37beb3069526e74cfa7109
---

如果希望 SDK 暂停执行以等待审批并重新核对方案，请使用线程。聊天、MCP 和调用 `agent.run(proposal)` 的表单都支持这一流程。

直接调用变更操作时，默认会立即执行处理程序。如果设置了 [`preview=True`](#preview-and-save-on-one-endpoint)，哈希值匹配时就会执行，无需重新报价。应用负责确认和恢复。

要使用[操作 ID 和直接调用预览](migration.md#changes-since-0.3.0)，请运行 `npm run setup` [从源码构建 SDK](../../CONTRIBUTING.md#build-and-check)。

## 定义变更操作

这项预订接受一至四位客人。这里的 `context` 是经过身份验证的预订服务。`quote(4)` 计算变更结果但不保存。请将 `revision` 保密，向客人展示摘要和变更内容。

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```python
from typing import Annotated, Literal, TypedDict
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: Guests, *, context, revision=None, action_id=None) -> Receipt:
    """Change the number of guests on my booking"""
    if revision is None and action_id is None:
        approval = context.approval
        revision, action_id = approval.revision, approval.action_id
    if not revision or not action_id:
        raise ValueError("Missing approval")
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

工具 ID `booking.update` 保持不变。线程中的每份方案都有自己的 `action_id`，并携带获批的 `revision`。直接保存时，请从应用中与这位客人、这笔预订和本次输入对应的审批记录中读取这两个值。

`context`、`revision` 和 `action_id` 都必须设为仅限关键字传递的参数。将名为 `action_id` 的业务字段映射到另一个名称不同的工具参数。

提交时，`change` 必须在同一次原子操作中检查访问权限和用餐人数、核对获批的修订版本，并确保每个操作 ID 最多保存一次。恢复时，`receipt` 返回匹配的回执；若写入已不可能提交，则返回 `not_executed`；若结果不确定，则返回 `unknown`。

## 线程存储

通过智能体和 MCP 执行变更操作需要持久化线程存储。[直接调用](#preview-and-save-on-one-endpoint)则无需此类存储。这里的 `db` 是应用的数据库适配器，其访问范围已限定为通过身份验证的所有者和相应预订。以下示例方法将快照存储为 JSON 文本。

```python
import json
from contextlib import asynccontextmanager

@asynccontextmanager
async def storage(thread_id):
    class Row:
        async def load(self):
            data = await db.read_snapshot(thread_id)
            return None if data is None else json.loads(data)

        async def save(self, snapshot):
            await db.commit_snapshot(thread_id, json.dumps(snapshot))

    async with db.thread_lock(thread_id):
        yield Row()
```

SDK 将快照对象传给 `save`。`load` 应返回解码后的对象，新线程则返回 `None`。所有工作进程必须共用每个线程的排他锁。每次保存都必须在返回前提交，包括执行变更操作前保存的执行权声明。若用一个事务覆盖整个持锁期间，就会延迟这次提交。

## 从提问到确认变更

设置 `version` 来标识已存储的契约。已保存操作的含义发生变化时，请更新版本。

模型可以通过 `preview_in_chat` 请求估价。如果只有确认变更的人可以查看方案，请使用 `preview`。

在异步函数中使用已打开的模型客户端和获授权的预订上下文。显示报价并等待下一条消息。预订人数仍为两人。

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What would four guests cost?", context=context)
```

只有当客人要求变更时，才将其消息传给同一线程。
`confirm_in_app` 由你的界面实现。每次都要显示完整预览，等待用户明确同意或拒绝。

```python
result = await thread.run("Change my booking to four.", context=context)
while result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await thread.resume(action_id=result.action_id, approved=approved, context=context)
```

如果价格发生变化，下一次预览将使用新的操作 ID。切勿沿用上一次的决定。只有 `result.action_status == "completed"` 才能确认变更已保存。

### 回复丢失后重新打开线程

显示方案之前，将 `thread.id` 保存在获授权的会话中。断开连接后，请重新验证客人和预订，并使用最新的上下文。先恢复已保存的线程，再考虑重试。

```python
reopened = agent.thread(id=saved_thread_id)
pending = await reopened.restore(context=context)
```

如果仍有预览待确认，请使用 `reopened` 和恢复的结果运行相同的决策循环。如果返回 `outcome_unknown`，请先[核实原始回执](../guides/recovery.md#verify-the-receipt)，再提供新的变更选项。

## 在现有表单中起草变更

用户可以先编辑建议值，再请求预览。没有工具的模型负责填充表单，另一个没有模型的智能体负责根据编辑后的值提出变更。

只有在验证不会改变可编辑值时，才能复用输入模式。否则，请使用普通的表单模式，仅在提出变更时执行一次转换。

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if draft.output is not None:
        form.fill(draft.output.model_dump())

# On Review, with the edited form values
actions = Agent(tools=booking_tools, storage=storage, version="booking-v1")

async def review(form, context):
    return await actions.run({"name": "update", "args": form.values()}, context=context)
```

调用 `await fill_draft(model, form)` 填充表单，点击**审核**时调用 `offer = await review(form, context)`。重新打开返回的线程以继续处理或恢复方案。显示完整预览并等待明确的决定。

## 编辑方案并刷新界面

要放弃现有方案并审核修改，请先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时获取编辑后的参数。继续编辑之前，请先等待协程执行完毕或调度该协程。

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## 将操作通知与聊天内容分开

用 `finish_reason` 判断本轮对话的状态，用 `action_status` 判断写入状态。如果刷新记录失败，请仅重试读取。

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## 在同一端点预览和保存

本示例单独定义了一个用于直接调用的工具。

对于一至四人的预订，使用同一个端点显示价格和保存变更。在服务器上设置预览模式。只接受客户端提供的用餐人数和可选的哈希值。应用负责提供已通过身份验证的预订。

```python
from typing import Annotated
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

def quote(guests: Guests, *, context):
    return context.quote(guests)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: Guests, *, context) -> int:
    return context.save(guests)

async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

### 预览

请返回非空白的 `summary`、非空白的私有 `revision` 和非空的 `changes` 对象，作为 `quote` 的结果。可选的 `warnings` 是字符串数组。序列化后的预览不得超过 16 KiB。

调用 `await submit(booking, 4)`。显示 `preview` 中的摘要、变更内容和警告。保留返回的 `hash`，供确认时使用。修订版本不对外公开。

直接预览时，请确保验证后的值与 JSON 兼容。智能体和 MCP 的变更操作还支持带类型的 Pydantic 模型，恢复时会根据已保存的输入重建模型。

### 确认

SDK 验证输入后，对 JSON 数组 `[toolId, normalizedInput]` 应用 SHA-256 算法来计算 `hash`。两次请求请使用同一个 SDK。

| 客人的决定 | 服务器调用 | 结果 |
| --- | --- | --- |
| 确认四人 | `await submit(booking, 4, hash)` | 直接执行 `save`，无需重新报价，返回已验证的结果。 |
| 改为三人 | `await submit(booking, 3, hash)` | 显示新预览并再次请求确认。 |
| 取消 | 不调用 | 预订保持不变。 |

在预览模式下，两个回调收到的都是规范化的 JSON。若顺序很重要，请使用字符串键和显式数组。成功时返回的输出结构应与 `{preview, hash}` 不同。

### 版本冲突

如果修订版本已变且没有写入任何内容，请返回 `{"status":"version_conflict"}`。调用者会收到 `{"status":"not_executed"}`。请获取新的预览并再次请求确认。

直接调用不会提供由 SDK 管理的修订版本或操作 ID。若需借助持久化记录恢复操作，请使用[线程审批](#define-an-action)。

## 延伸阅读

[存储与提交保证](../guides/approval.md#what-the-host-guarantees) · [恢复](../guides/recovery.md)

[计价](../../test/booking.py) · [SQLite 存储](../../test/worker.py) · [表单审批](../../test/direct.py) · [重启测试](../../test/journey.py)
