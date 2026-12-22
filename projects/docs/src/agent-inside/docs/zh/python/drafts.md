---
title: "预览、审批和恢复变更"
sourceRevision: 37cec7b7d1da604bf0c13593e5463ab33578e3c68cf1822a017158415aae8661
---

可以从[可编辑的表单](#draft-a-change-in-an-existing-form)或[聊天请求](#from-a-question-to-a-confirmed-change)开始。两种方式都需要[限定作用域的存储和记录回执的服务](../concepts/approval.md#what-the-host-guarantees)。以下示例节选自异步处理程序。应用负责提供表单、经过身份验证的上下文和存储。

## 在现有表单中起草变更

客人想在两人预订的基础上再加两个座位。将界面显示的人数告诉模型，并复用操作的输入模式来约束回复。起草变更的智能体没有工具。独立的表单处理程序不使用模型，因此保存修改不会触发再次生成。在表单中显示已通过验证的四人草稿。客人将人数改为三人，然后选择**审核**。

只有在验证不会改变可编辑的值时，才能复用输入模式。如果模式会转换输入（例如把主人计入宾客人数），请为草稿单独定义不做转换的表单模式。只在将编辑后的输入提交为提案时执行一次转换。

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

将 `test` 加入模块搜索路径。调用 `await fill_draft(model, form)` 填充表单，选择**审核**时调用 `offer = await review(form, context)`。按名称执行操作会新建线程。用返回的线程 ID 重新打开线程，即可恢复方案或继续处理。显示三人的预览和新价格。审批期间不会运行模型。只有在用户针对该预览作出明确决定后才能继续。

用 `./check.sh` [运行表单示例](../../test/direct.py)。它会恢复方案，并验证审批后恰好写入一次三人预订。

## 编辑方案并刷新界面

加载存储数据时，应用可以允许用户继续编辑表单。直接调用操作时，SDK 在开始处理调用时捕获参数。请先等待调用完成或调度协程，再执行后续步骤。每次操作都要使用最新的获授权上下文。

如果用户明确选择放弃当前方案并重新编辑，请先拒绝该方案。仅凭一条新的聊天消息无法确定用户意图。请让原方案保持待处理状态，直到用户作出决定。

选择**放弃并审核修改**时，请使用原方案 ID。不使用模型的线程支持 `resume` 和 `restore`。只有拒绝成功后，才能通过智能体提交编辑后的值。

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

先显示报价。将客人的实际回复作为 `guest_message` 传入。绝不能替客人生成同意声明。将线程 ID 保存在获授权的会话中。重启后，使用保存的 ID 和最新的 `context` 重新打开线程。应用负责提供 `model`、`storage` 和确认界面。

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
