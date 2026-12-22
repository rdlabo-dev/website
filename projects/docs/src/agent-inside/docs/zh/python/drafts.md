---
title: "实现审批 · Python"
sourceRevision: 9c649b7b10a19c6bd7d512fb58450538c4fc9fa0d5f643a979cdd1d4fba000be
---

变更操作可以从聊天或表单发起。两者都会生成一份方案，供用户在应用保存任何内容之前查看。

## 定义变更操作

这里的 `context` 是经过身份验证的预订服务。`quote(4)` 计算变更结果但不保存。请将 `revision` 保密，向客人展示摘要和变更内容。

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
from typing import Literal, TypedDict
from agent_inside import tool

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: int, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: int, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

提交时，`change` 必须在同一次原子操作中检查访问权限、核对获批的修订版本，并确保每个操作 ID 最多保存一次。恢复时，`receipt` 返回匹配的回执；若写入已不可能提交，则返回 `not_executed`；若结果不确定，则返回 `unknown`。

## 从提问到确认变更

模型可以通过 `preview_in_chat` 请求估价。如果只有确认变更的人可以查看方案，请使用 `preview`。请使用持久化存储并为每个线程设置排他锁。提供一个异步上下文管理器，返回一条带有 `load` 和 `save` 方法的记录。每次保存都必须在返回前提交。

显示报价。将客人的下一条消息作为 `guest_message` 传入，然后在确认界面中显示由此产生的方案。将线程 ID 保存在获授权的会话中，并在重新打开时获取最新的上下文。

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What if I changed my booking to four?", context=context)
# Only on the guest’s next message, after displaying the quote
offer = await thread.run(guest_message, context=context)

reopened = agent.thread(id=thread.id)
result = await reopened.restore(context=context)

if result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await reopened.resume(action_id=result.action_id, approved=approved, context=context)
if result.action_status == "completed":
    context.receipt(result.action_id)
```

将决定绑定到屏幕上的操作 ID。若条款有变，请显示新预览并等待新的决定。如果回复丢失，请先恢复原线程，再提供重试选项。

在 Python 变更操作中，`action_id` 和 `context`、`revision` 一样，都是由宿主提供、仅限关键字传递的参数。如果另有同名业务字段，请在工具中为其另取名称，再映射到现有函数。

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

## 延伸阅读

[存储与提交保证](../concepts/approval.md#what-the-host-guarantees) · [恢复](../concepts/recovery.md)

[计价](../../test/booking.py) · [SQLite 存储](../../test/worker.py) · [表单审批](../../test/direct.py) · [重启测试](../../test/journey.py)
