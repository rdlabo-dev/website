---
title: "错误与取消"
sourceRevision: "1badf9ce18e7575e173758543562d27bb55accc9e916a8d5d89755efb15c828f"
---

在应用调用 SDK 的位置捕获工具异常。查询、生成初始预览、审批时重新计算预览以及写入都可能抛出异常。由应用决定是否重试。

仅当已批准的修订版本过期，且应用已确认没有写入任何内容时，才使用 `@agent-inside/core` 或 `agent_inside` 中的 `VersionConflictError`。对于托管操作，SDK 会将写入处理函数抛出的这一异常转换为 `not_executed`。使用 `preview: false` 或 `preview=False` 直接调用时，异常会传给调用方。输出验证可能在写入后失败，因此重试前请先检查原操作。

## 一轮交互停止时

捕获 `@agent-inside/core` 或 `agent_inside` 中的 `AgentError` 并检查 `reason`。异常消息为开发者提供提示，具体措辞可能变化，因此请根据字段值决定后续处理。应用异常和取消信号会分别传播。如果收到 `outcome_unknown`，请检查原写入操作。

| 异常字段 | 类型 | 可用性 |
| --- | --- | --- |
| `reason` | string | 始终提供。请参阅下表。 |
| `limitReason` (Python `limit_reason`) | string | `limit` 的可选详细信息，值为 `request_size` 或 `token_budget`。 |

| 原因 | 恢复方法 |
| --- | --- |
| `thread_conflict` | 检查调用方的访问范围和线程 ID。并发保存也可能导致冲突。修改预订时，请先恢复最新的提案或回执，再请用户重新决定。 |
| `limit` | 如果有 `limitReason`（Python 中为 `limit_reason`），请检查该字段。[缩小请求规模或调整预算](context.md#limits)。 |
| `max_steps` | 缩小问题范围或减少查询次数。重复提交相同请求可能再次达到步数上限。 |
| `error` | 检查本轮日志、提供商响应和输出模式。重试前先核实所有可能已经执行的写入。 |

## 取消

使用 `AbortSignal` 中止 TypeScript 请求，或取消 Python 任务。异步读取和预览应继续传递信号，或允许 `asyncio.CancelledError` 向上传播。同步任务无法在调用途中中断。

对于通过智能体或 MCP 发起的已批准写入和立即写入，运行时会先取得执行权。在运行时取得执行权之前取消可阻止执行。如果取消发生在保存执行权记录的过程中，运行时会完成该步骤，并在写入被阻止时记录 `not_executed`。一旦运行时开始执行已取得执行权的写入，即使调用方断开连接，它也会继续执行并尝试保存回执。如果有线程 ID，请恢复线程以检查结果。

使用 `preview: false` 或 `preview=False` 直接调用操作函数会跳过获取执行权的步骤。取消可能中断调用，SDK 也不会保存回执。重试前请先用应用的请求 ID 向服务查询。

## 结果未知时

如果 SDK 在开始写入前已保存线程，但无法确认写入结果，就会返回 `outcome_unknown` 状态。请将这个结果状态与 `AgentError.reason` 分开处理。

用恢复的 `actionId`（TypeScript）或 `action_id`（Python）在已认证范围内查询原服务的写入。即使智能体或 MCP 跳过预览，该 ID 也能标识已取得执行权的操作，但不能证明已获批准。缺少回执时结果仍不确定。即使人数与请求一致也不能证明原写入成功。

- 如果服务确认已写入，请显示回执并重新加载预订。
- 如果服务保证原写入永远不会提交，可以再次请求审批。
- 如果结果仍不确定，请暂缓重新提交，并请运维人员调查。在新线程中重新提交会生成新的提案 ID，可能导致同一修改被执行两次。

重新发送同一决定可能返回最新结果。已过期或相互冲突的决定无法触发写入。保存下一轮交互时会替换上一次决定，因此请将返回的 ID 与原提案 ID 进行比较。

关于如何处理恢复后的各种状态，请参阅审批指南。

- [TypeScript](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Python](../python/approval.md#recover-when-no-response-arrives-after-approval)
