---
title: "对话"
sourceRevision: 8ca1c07f76b758e9cec2eb9088c1c03891d1abc50421d440738f6e1c0c167f68
---

经过 [首次查询可用时段](README.md) 后，“六个人呢？”才有明确含义。只需创建一次线程，每轮调用 `await thread.run(question, context=shop)`。`thread.run_streamed` 接受相同选项。每个线程按顺序运行各轮，仅追加已完成的问答对。用户在轮次中途更正请求时，保存的问题按顺序包含引导队列已确认的每项更正。未消费的更正保留在队列中。参见 [运行选项](api.md)。

## 继续对话

一次性绑定存储，并使用应用提供的可信所有者作用域。

```python
async def reply(agent, store, owner, question, shop, thread_id=None):
    saved = agent.threads(store)
    thread = (saved.resume_thread(thread_id, scope=owner) if thread_id is not None
              else saved.start_thread(scope=owner))
    return thread.id, await thread.run(question, context=shop)
```

使用稳定的非空字符串标识所有者。绝不接受客户端提供的作用域。当相同工具公开不同记录时，请更改作用域。工具集变更时请新建线程。为保存的回答设置保留策略。如果已自行管理历史记录，`agent.run(question, prior=pairs)` 可接受有序问答对。

## 恢复操作

对于已保存的线程，显示 [日志](confirmation.md) 中的待处理预览，并将用户决定绑定到返回的 `interrupt_id`。

```python
async def decide(thread, pending, approved, journal, shop):
    return await thread.resume(pending.interrupt_id, approved=approved,
                               journal=journal, context=shop)
```

审批仍要求宿主的 `approve` 回调核对确切记录和当前权限。预览变更后必须重新决定。响应丢失后使用 `recover`。它不能批准待处理的变更。

## 重启后恢复

使用 `python -I examples/python/thread.py` [运行 SQLite 示例](../../examples/python/thread.py)。它会在连接中断后重新打开数据库，并利用已完成的轮次回答追问。

持久化对话使用 `agent.threads(store)`。宿主提供异步上下文管理器 `store(scope, thread_id)`，在整个轮次内持有排他锁。它提供带异步方法 `load()` 和 `save(snapshot)` 的对象。加载时返回已保存的字典，新对话则返回 `None`。每次保存必须独立提交，即使该轮后续步骤中断也不例外。请使用可信的所有者作用域和独立于此存储的操作日志。

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

先使用 `agent.start_thread(scope=owner)`。保留线程 ID，并在开始工作前向 `thread.run` 传入服务器生成的唯一 `run_id`。恢复时根据已保存的问题和已完成的历史记录重新读取。请再次提供当前权限和原始预算。持久化预算需要稳定的非空 `budget.scope`。恢复和丢弃都要求使用相同的账户作用域。将余额保存在可信存储中。预算限制导致审批停止时，待处理决定仍有效。线程会先保存更正，再向队列确认。重复推理可能产生费用。对于操作，请使用带版本的智能体，并在两次调用中都传入原始 `operation` 和 `journal`。已认领的操作通过核对恢复。切勿新建操作以绕过不确定的结果。使用 [丢弃](confirmation.md#cancel-before-dispatch) 停止待处理请求。带检查点的轮次拒绝 `output`。需要类型的轮次请使用本地线程。
