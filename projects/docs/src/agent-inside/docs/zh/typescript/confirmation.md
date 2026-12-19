---
title: "暂停和恢复操作"
sourceRevision: 4377f028d3cd16a45a8e60584a0696593d69ae96194b54aba50b95291ef6eb8f
---

顾客希望将预订人数从两人改为三人。保存前请展示新总价。若审批期间价格有变，请重新征求同意。预订服务必须在同一事务中检查调用者的权限和预订版本。

如果访客只是想编辑表单，那么可以使用 [表单建议](screen.md)。对于基于 `@agent-inside/core/client` 构建的、与框架无关的浏览器状态控制器，请参考 [无头审批界面设计方案](headless-ui.md)。

## 定义操作

在 `context.booking` 中，针对顾客选中的预订复用 [`bookingTools`](tools.md#ask-what-would-change)。`updateBooking` 的预览展示人数和总价如何从两人 11,500 日元变为三人 15,500 日元。其 `execute` 将获批的修订版本和幂等键传给 `booking.change`。

## 一次注册，按请求决策

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools: bookingTools })
  .threads({ conversations }, { version: 'booking-v1', ttlMs: 300_000 });
const thread = agent.startThread({ scope });
let turn = await thread.run('Change my booking to three', { context });
while (turn.finishReason === 'interrupted') {
  const { interruptId, summary, changes, warnings, expiresAt } = turn.interrupt;
  const approved = await showConfirmation({ summary, changes, warnings, expiresAt });
  turn = await thread.resume({ interruptId, approved }, { context });
}
console.log(turn.finishReason, turn.text);
```

根据当前服务器会话推导 [作用域与上下文](http.md#per-user-tool-permissions)。单独请求审批时，用 `agent.resumeThread(threadId, { scope })` 重新打开已保存的线程，并将最新上下文传给 `resume`。仅转发明确决策界面提供的 `{ interruptId, approved }`。运行时拒绝多余字段。切勿将自由文本回复视为批准。

使用 `satisfies Tools<Context>` 保留每个工具的种类。若启用了检查点且工具可能只有读取操作，调用前请检查 `thread.resume` 是否存在。只读映射仅支持恢复。

默认 TTL 为五分钟。工具实现或模式发生不兼容变更时，请更新 `execution.version`。参数必须能通过 JSON 无损往返。运行时重新验证原始输入，并将解析结果与已保存的参数进行核对。成功的 `resume` 返回文本 RunResult，模型用量为零。如果配置了 `reply(result)`，首次批准会使用它。重复批准返回 `Action completed.`

## 检查结果

`execute` 成功返回即表示操作完成。请在这里处理 `{ ok: false }` 等服务错误。若在认领操作后抛出错误，操作结果可能无法确定。重试前请先[核对结果](#reconcile-an-uncertain-write)。

仅设置 `preview` 时，操作需要审批，聊天可在变更请求前展示 [显示预览](tools.md#ask-what-would-change)。若预览仅用于确认，请使用 `approval: 'required'`。

指定显式策略时，将 `approval` 设为 `'required'`、`'not_required'` 或根据已验证输入和请求上下文返回其中一个值的函数。强制和动态策略需提供无副作用的 `preview`。仅常量 `'not_required'` 可省略它。预览失败或无效时停止执行。

返回不超过 16 KiB 的普通 JSON，其中须包含非空的 `revision` 和 `summary`、一个 `changes` 对象，还可包含字符串数组 `warnings`。每项变更应提供 `before` 值、`after` 值或两者。面向用户的摘要应涵盖所有重要细节，包括费用和警告。

在确认写入之前，运行时会重新计算预览结果。如果任何字段发生更改，包括在同一版本中修改警告或费用信息，那么就需要重新做出决策。对象键的顺序被忽略了。重新发生的中断会有一个新的ID，同时原有的有效期也会重新计算。需要显示更新后的摘要，并重新获取决策结果。业务模块API必须检查权限以及可用性，同时还需要与写入操作一起处理`expectedVersion`原子性操作，并确保提供的幂等性密钥能够正常工作。只有当条件性写入没有产生任何效果，且需要重新生成预览结果时，才返回`{ status: 'version_conflict' }`。

如果某个操作是必执行的，且无法获得确认流程的重新启动许可，那么该操作将会在 `confirmation_required` 处停止。独立调用以及 MCP 的调用方式无法获得代理的批准。只有在不立即执行会带来风险的情况下，或者有其他可信的层可以确保确认流程的顺利进行时，才应使用 `'not_required'`。

## 选择预览审核人

配合中断设置 `execution.requireApproval: true`，即使是立即执行的操作也要经过人工审批。此策略下，未提供有效预览的操作无法执行。提供 `execution.reviewPreview`，可询问宿主选择的模型是否继续。例如，宿主可以请审核模型对照客户声明的上限核对费用。

```ts
async function reviewPreview(display: Omit<ToolPreview, 'revision'>) {
  return (await reviewModel.check(display)) === 'continue' ? 'continue' as const : 'stop' as const;
}
```

该回调函数会接收摘要信息、修改内容以及可选的警告信息。主机拥有其模型连接、相关成本以及超时时间等设置。返回 `'continue'` 时，所有需要人工审批的环节仍然需要继续进行。如果目标发生了修改，那么在再次发出中断请求之前，需要重新进行审核。如果需要进行恢复操作，则不需要额外的推理过程。请确保敏感数据不会显示在显示字段中。

## 存储与故障恢复

使用持久的 `ThreadStore` 与 `withLock`。将包含私有中断记录的完整快照字符串，存储在其不透明的键下。像对待原始数据一样来保护这一记录。通过加载、声明、业务执行以及接收保存等操作，实现跨员工的独占锁机制。每次保存操作都必须是可恢复的，即其承诺在完成后能够得以实现。那些在写入操作后能够回滚声明或自动重新执行回调函数的事务方式并不合适。

| 国家/政府 | 行为 |
| --- | --- |
| 待处理 | 该任务已经完成，并释放了锁定状态。现在会出现新的消息，直到做出决定或任务到期为止。 |
| 已过期、无效或被拒绝使用 | 原始的命令无法再执行了。需要重新提交一个新的请求来进行处理。 |
| 已领取 | 先持久化操作的领取记录，再执行写入。结果不确定时切勿重试。 |
| 已完成 | 只要回执仍有效，重复批准就会返回 `Action completed.`。下一轮对话会替换回执。 |

当下一个问题再次出现在同一个授权线程中时，Workers和AI SDK会将最后完成或被拒绝的审批状态传递给后续的处理环节。这个信号中不包含任何审批ID、相关参数或结果信息。一旦某个请求被停止，那么已经完成的操作就无法被撤销了。对于需要撤销的操作，需要显示其记录的结果，并重新进行审批。

工作进程丢失或回执保存失败后，已被领取的线程会拒绝新任务。在同一存储锁的保护下，将中断 ID 与业务侧的 API 核对，再将记录标为完成或失效。

待处理记录保存后，服务器观察者收到 `interrupt.created`。首次持久化审批决定后，则收到 `interrupt.resolved`。批准表示已保存执行权认领记录，其他结果为拒绝、过期或失效。系统会在访问时检查是否到期。事件只是尽力传送的遥测数据，不含审批 ID，不能代替回执。

### 取消待处理操作

断开连接、关闭某个流或终止某个HTTP请求，并不会撤销已保存的批准请求。若要取消该请求，需要提交`approved: false`，并提供相应的中断标识。在多个设备上，最终由第一个做出决策的实体来决定。取消操作无法撤销已执行的写入操作。只有处于相同授权范围内的原始主体才能做出决策。切勿通过冒充请求者来委托批准任务。MCP和`bindTools()`分别负责执行批准和确认操作，它们无法访问已保存的决策结果。

### 核对结果不确定的写入

Action 可提供 `reconcile: async ({ idempotencyKey, context, abortSignal }) =>
context.booking.lookupOutcome(idempotencyKey, abortSignal)`。使用在 `execute` 中转发的同一键查询权威业务账本。返回 `completed`、`not_executed`（确定无影响，包括进行中的工作）或 `unknown`。最终一致性索引中查不到时结果仍未知。

对于已认领的操作，重新提交原始批准信息，或在启用检查点时使用 `thread.recover(runId)`。运行时会在线程锁内重新检查授权和执行版本。若认领记录附有执行检查点，预算账户也必须与保存的账户一致。如果仅启用中断，认领记录不会保存预算账户。

即使已过期，对账也只查询操作状态，不会调用模型或重试写入。确认结果后，确定性的回执会替换认领记录。确认未执行后，必须发起新请求。若结果未知、发生异常或缺少处理程序，认领记录仍保持阻塞状态。查询本身必须能够安全重复执行。
