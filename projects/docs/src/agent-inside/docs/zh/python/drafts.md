---
title: "审批与恢复"
sourceRevision: 141c66126dc550d712b9e6d04d1ea0dd2951fe37e6a3bb4217d5f371b9d5fd55
---

[可编辑的表单](#draft-a-change-in-an-existing-form)和[聊天请求](#from-a-question-to-a-confirmed-change)都需要[限定作用域的存储和记录回执的服务](../concepts/approval.md#what-the-host-guarantees)。以下示例节选自异步处理程序。应用负责提供表单、经过身份验证的上下文和存储。

## 在现有表单中起草变更

负责起草的智能体在无法访问工具的情况下填充可编辑的表单。另一个不使用模型的智能体将客人编辑后的值提交审批。只有在验证不会改变这些值时，才能复用操作的输入模式。否则，请使用不做转换的表单模式，仅在提出变更时执行一次转换。

```python
from agent_inside import Agent
from booking import booking_tools, update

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

将 `test` 加入模块搜索路径。调用 `await fill_draft(model, form)` 填充表单，选择**审核**时调用 `offer = await review(form, context)`。重新打开返回的线程即可继续处理或恢复方案。请显示完整预览，等待明确的决定。

用 `npm test` [运行表单示例](../../test/direct.py)。它会恢复编辑后的方案，并验证审批后变更恰好写入一次。

## 编辑方案并刷新界面

要放弃现有方案并审核修改，请先拒绝当前显示的操作 ID 对应的方案。仅发送聊天消息不会改变方案的待处理状态。每次操作都请使用最新的上下文。SDK 在开始处理时捕获编辑后的参数。继续编辑前，请先等待协程完成或将其调度执行。

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## 从提问到确认变更

如果预览仅用于确认，请使用 `preview`。若允许模型查看只读的估价结果，请选择 `preview_in_chat`。两者都会返回私有的 `revision`，供服务在提交时核对。

显示报价，将客人的实际回复作为 `guest_message` 传入。将线程 ID 保存在获授权的会话中，并在重新打开时重新构建 `context`。应用负责提供 `model`、`storage` 和确认界面。

使用异步上下文管理器，返回一条提供 `load` 和 `save` 方法的记录。每次保存都必须在返回前提交。

[预订工具](../../test/booking.py) · [SQLite 宿主](../../test/worker.py)。运行时请将 `test` 加入 Python 模块搜索路径。

```python
from agent_inside import Agent
from booking import booking, booking_tools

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

如果回复丢失，请先[恢复原线程](../concepts/recovery.md)，再重试。如果条款已变更，请显示新方案，等待新的决定。始终使用与方案一起显示的操作 ID。

在 Python 操作中，`action_id` 和 `context`、`revision` 一样，都是由宿主提供、仅限关键字传递的参数。如果另有同名业务字段，请在工具中为其指定不同的名称，并映射到现有函数。

## 将操作通知与聊天内容分开

用 `finish_reason` 判断本轮对话的状态，用 `action_status` 判断写入状态。显示成功信息之前，请先[核实结果](../concepts/recovery.md)。如果刷新记录失败，仅重试读取。

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(booking(context=context))
```

回复丢失后的恢复流程请参见[重启测试](../../test/journey.py)。
