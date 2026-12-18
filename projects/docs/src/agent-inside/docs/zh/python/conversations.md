---
title: "对话"
sourceRevision: 575c8b660a941c9b3bdd66b1e56996a6e268e1dd8673978c69f3239afe46ac60
---

“六人呢？”要结合[首次空位查询](README.md)来理解。只需创建一次线程，然后每轮调用 `await thread.run(question, context=shop)`。`thread.stream` 接受相同的选项。每个线程会串行执行各轮对话，仅追加已完成的问答对。如果用户在对话中途修正请求，保存的问题将按顺序包含引导队列已确认的每条修正。尚未使用的修正仍保留在队列中。参见[运行选项](api.md)。

## 继续对话

将快照保存到可信存储中。根据已验证身份的租户和用户查找快照。每次请求都要单独加载调用者当前可用的服务。

```python
async def reply(agent, question, shop, owner, saved=None):
    thread = (agent.resume_thread(saved, scope=owner) if saved is not None
              else agent.start_thread(scope=owner))
    result = await thread.run(question, context=shop)
    return result, thread.snapshot()
```

使用稳定且非空的所有者字符串。其他作用域不能恢复该快照。切勿接受客户端提供的快照或作用域。快照包含线程 ID、作用域和对话记录，不包含服务或审批权限。若多个进程可以处理同一对话，请在加载、运行和保存期间锁定存储。为保存的回答制定保留策略。如果已自行管理历史记录，`agent.run(question, prior=pairs)` 可以接受有序问答对。

## 恢复操作

历史记录为模型提供上下文。待审批操作或结果不确定的写入还需要[原始操作 ID 和日志](confirmation.md)。

## 重启后恢复

使用 `python -I examples/python/thread.py` [运行 SQLite 示例](../../examples/python/thread.py)。它会在连接中断后重新打开数据库，并利用已完成的轮次回答追问。

对于持久化对话，将 `storage=store` 传入 `Agent`。宿主提供异步上下文管理器 `store(scope, thread_id)`，在整轮对话期间持有排他锁。它提供一个具有异步方法 `load()` 和 `save(snapshot)` 的对象。加载时返回已保存的字典，新对话则返回 `None`。即使本轮后续执行中断，每次保存也必须独立提交。请使用可信的所有者作用域，并将操作日志与该存储分开。

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

先调用 `agent.start_thread(scope=owner)`。保留线程 ID，在开始工作前将服务器生成的唯一 `run_id` 传给 `thread.run`。恢复时，从保存的问题和已完成的历史记录重新开始读取。请再次提供当前访问权限和原始预算。持久化预算要求稳定且非空的 `budget.scope`。恢复和丢弃操作必须使用同一账户作用域。将账户余额保存在可信存储中。若审批因预算限制暂停，待处理的决定仍然可用。线程会先保存修正，再向队列确认。重复推理可能产生费用。对于操作，请使用带版本的智能体，两次调用都传入原始的 `operation` 和 `journal`。已认领的操作通过对账恢复。切勿新建操作来绕过不确定的结果。使用 [discard](confirmation.md#cancel-before-dispatch) 停止待处理请求。带检查点的轮次不接受 `output`。需要带类型的轮次时，请用快照管理线程。
