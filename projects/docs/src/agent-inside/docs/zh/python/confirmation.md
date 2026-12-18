---
title: "暂停和恢复操作"
sourceRevision: b28139d89ec13e230e14b741910a9c766ae0ff503ba46ae63a5893b30c21b39c
---

顾客希望将预订人数从两人改为三人。保存前，先展示总价将从 11,500 日元变为 15,500 日元。若审批期间价格有变，请重新征求同意。预订服务必须在同一事务中检查调用者的权限和预订版本。

## 定义操作

在 `actions` 中注册写入操作。持久化和幂等性由应用负责。对于[无版本的操作](api.md#agent)，仅当 `approve(name, args)` 返回字面值 `True` 时才允许执行。

将集合`contract_version`设置为将此代理上的所有操作与用户批准的预览内容绑定。在这种模式下，`approve(pending)`可以获取完整的预览信息。每个操作只接受来自运行时的仅包含关键字的参数`expected_version`。模型仅提供业务相关的参数。

将 `reservations` 和 `journal` 绑定到已认证的调用者。在异步处理程序中，写入和日志应使用相同的 `operation_id`。

```python
from agent_inside import Agent

async def change_booking(model, question, reservations, operation_id, journal, approve):
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, actions=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## 恢复操作

使用相同的问题、ID 和日志再次运行即可恢复。如果提供预算，请设置稳定且非空的 `scope` 字符串来标识账户和计费策略。更改、移除或添加作用域后，现有操作将无法继续审批和对账。

- 若操作声明了[预览](tools.md#preview-a-change)，两条路径都会使用该函数。否则由 `journal.preview(name, args)` 读取当前修订号、摘要和变更。
- `approve(pending)` 检查了该记录的同意情况。将 `False` 返回以进行延迟处理。如果获得批准，则将记录恢复到 `approved` 状态，同时保留当前的 `authorized`、`valid` 和 `revision` 信息。如果预览内容发生了更改，则需要再次获得同意才能继续使用该记录。
- `journal.pending(record)` 保存延迟处理的请求，或核对已有的相同待处理记录。成功时返回字面值 `True`。任何其他结果（包括 `None`）都会以 `thread_conflict` 结束运行。切勿覆盖已领取的记录。预览发生变化时，先确认同一操作的待处理记录仍与读取时一致，再以原子方式仅替换该记录。
- `journal.claim(record)` 再次检查了权限和有效期。原子性地执行了该操作，并获得了包含相同信息的记录，记录编号为 `claimed`。如果请求失败，则返回 `False`。
- 在提交时再次检查权限。将相关凭证与更新记录一起保存。如果操作成功，则返回相应的字符串；如果条件性更新失败，则返回`{"status": "version_conflict"}`。对于已确认的冲突情况，需要重新开始操作。如果响应丢失，那么`journal.load()`必须返回已保存的凭证，这样`journal.reconcile(call)`就可以在不进行再次写入操作的情况下，查询到相关凭证。

[恢复示例](examples.md#inspect-a-recovery)展示了如何通过核对回执恢复丢失的响应。有关带版本的写入，请参阅 [SQLite 预订测试](../../sdk/python/tests/test_agent.py)。[不带版本的日志](../../runtime/README.md#resume-a-pending-approval)使用另一种 `claim` 回调，成功时返回 `True`。


## 调度前取消

对于有检查点的请求，请在经过身份验证的应用路由中调用 `await thread.discard(run_id, context=shop, operation=key, journal=journal)`。即使失去执行权限或操作契约发生变化，会话所有者仍可撤回这条待处理请求。首次保存待处理记录后丢失确认消息时也可以撤回。线程在写入日志前保存用于比对的键。该键不授予执行权限。

独立的聊天或 MCP 操作仍需通过当前的权限和契约检查。对于独立聊天或 MCP 操作，请将宿主持有的原始记录准确传给 `await agent.cancel_pending(record, context=shop, operation=key, journal=journal)`。使用预算时，还要将原始 `budget` 传给 `discard`。两者都要求 `journal.cancel(expected, replacement)` 原子地比较完整的待处理记录，并且仅在完全匹配时才持久化已取消的替换记录。成功时返回字面值 `True`。在该事务中再次检查归属。

若线程在写入任何日志条目前就已停止，`discard` 会调用 `journal.cancel(None, replacement)`。请在同一事务中核验所有者，并仅当操作 ID 仍未使用时插入取消记录。已存在的待处理或认领记录必须优先于本次插入。

如果日志已保存取消记录，但线程存储失败，请用相同的 ID 重试 `discard`。如果取消记录匹配，线程即可清除检查点，无需再次写入日志。

用原始 ID 保留已取消记录，让重试返回 `cancelled`。过时的决定或已认领的操作不能这样取消。请先核对已认领操作的结果，再开始新操作。关闭流或拒绝重新检查 MCP 审批并不会取消已有业务操作。
