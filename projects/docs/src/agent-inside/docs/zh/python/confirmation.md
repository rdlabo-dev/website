---
title: "暂停和恢复操作"
sourceRevision: 258ef6cea1c365c7d3cf7424432fe51fe5445113d8d43e8a61575013ca38ac68
---

顾客希望将预订人数从两人改为三人。保存前，先展示总价将从 11,500 日元变为 15,500 日元。若审批期间价格有变，请重新征求同意。预订服务必须在同一事务中检查调用者的权限和预订版本。

## 定义操作

使用 `@tool(kind=ToolKind.ACTION)` 标记写入并在 `tools` 中注册。应用负责持久化和幂等性。对于 [无版本操作](api.md#agent)，只有 `approve(name, args)` 返回字面值 `True` 才允许执行。

设置 `contract_version`，将该智能体的每个操作绑定到用户批准的预览。在此模式下，`approve(pending)` 接收完整预览。日志必须保留预览及其修订版本。若缺少这些数据，恢复待处理或已认领的记录将返回 `thread_conflict`。每项操作接收运行时仅通过关键字传入的 `expected_version`。模型只提供业务参数。

将 `reservations` 和 `journal` 绑定到已认证的调用者。在异步处理程序中，写入和日志应使用相同的 `operation_id`。

```python
from agent_inside import Agent, ToolKind, tool

async def change_booking(model, question, reservations, operation_id, journal, approve):
    @tool(kind=ToolKind.ACTION)
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, tools=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## 恢复操作

对已存储的对话，使用 [thread.resume](conversations.md#resume-an-action)。对于独立的 `agent.run`，使用相同问题、ID 和日志再次运行。若提供预算，请使用稳定的非空 `scope` 字符串标识账户和计费策略。更改、删除或添加作用域将导致现有操作无法审批和核对。

- 若操作声明了[预览](tools.md#preview-a-change)，两条路径都会使用该函数。否则由 `journal.preview(name, args)` 读取当前修订号、摘要和变更。
- `approve(pending)` 检查了该记录的同意情况。将 `False` 返回以进行延迟处理。如果获得批准，则将记录恢复到 `approved` 状态，同时保留当前的 `authorized`、`valid` 和 `revision` 信息。如果预览内容发生了更改，则需要再次获得同意才能继续使用该记录。
- `journal.pending(record)` 保存延迟处理的请求，或核对已有的相同待处理记录。成功时返回字面值 `True`。任何其他结果（包括 `None`）都会以 `thread_conflict` 结束运行。切勿覆盖已领取的记录。预览发生变化时，先确认同一操作的待处理记录仍与读取时一致，再以原子方式仅替换该记录。
- `journal.claim(record)` 再次检查了权限和有效期。原子性地执行了该操作，并获得了包含相同信息的记录，记录编号为 `claimed`。如果请求失败，则返回 `False`。
- 在提交时再次检查权限。将相关凭证与更新记录一起保存。如果操作成功，则返回相应的字符串；如果条件性更新失败，则返回`{"status": "version_conflict"}`。对于已确认的冲突情况，需要重新开始操作。如果响应丢失，那么`journal.load()`必须返回已保存的凭证，这样`journal.reconcile(call)`就可以在不进行再次写入操作的情况下，查询到相关凭证。

[恢复示例](examples.md#inspect-a-recovery)展示了如何通过核对回执恢复丢失的响应。有关带版本的写入，请参阅 [SQLite 预订测试](../../sdk/python/tests/test_agent.py)。[不带版本的日志](../../runtime/README.md#resume-a-pending-approval)使用另一种 `claim` 回调，成功时返回 `True`。

## 调度前取消

对于有检查点的请求，请在经过身份验证的应用路由中调用 `await thread.discard(run_id, context=shop, operation=key, journal=journal)`。即使失去执行权限或操作契约发生变化，会话所有者仍可撤回这条待处理请求。首次保存待处理记录后丢失确认消息时也可以撤回。线程在写入日志前保存用于比对的键。该键不授予执行权限。

独立聊天或 MCP 操作的取消由宿主负责。有预算时，还要向 `discard` 传入原始 `budget`。无论使用 `discard` 还是得到否定的 `resume`，都要求 `journal.cancel(expected, replacement)` 以原子方式比较整条待处理记录，只有匹配时才写入已取消状态的替代记录。成功时返回字面值 `True`。在同一事务中重新检查所有权。

若线程在写入任何日志条目前就已停止，`discard` 会调用 `journal.cancel(None, replacement)`。请在同一事务中核验所有者，并仅当操作 ID 仍未使用时插入取消记录。已存在的待处理或认领记录必须优先于本次插入。

如果日志已保存取消记录，但线程存储失败，请用相同的 ID 重试 `discard`。如果取消记录匹配，线程即可清除检查点，无需再次写入日志。

用原始 ID 保留已取消记录，让重试返回 `cancelled`。过时的决定或已认领的操作不能这样取消。请先核对已认领操作的结果，再开始新操作。关闭流或拒绝重新检查 MCP 审批并不会取消已有业务操作。
