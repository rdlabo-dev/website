---
title: "用量与费用"
sourceRevision: f47103daa94d9517db2e2fed8d746c80db89955115f77a71896ecfdb685593ef
---

一个回答会消耗多少个 token？查询一次空位可能需要多次调用模型。请为整轮对话设置预算，同时计入审核和生成的用量。要衡量同一任务的额外开销，请[与 AI SDK 比较模型调用次数和延迟](../../eval/README.md#compare-with-ai-sdk)。

每次运行都传入预算，例如 `budget: { limitTokens: 500_000, usedTokens: 120_000 }`。每轮最多预留 12,000 个 token 或账户余额，以较小者为准。可在预算中设置 `maxTurnTokens` 来调整上限。每次新调用前都会检查可用额度。已经开始的调用可能超出额度，所有报告的 token 都会计费。额度耗尽时，系统在推理前返回 HTTP 429。如果结构化轮次在下一步开始前触及上限，默认处理程序会返回 429，若流已打开则发送错误事件。

`limitTokens` 不会按日历周期重置。默认计数器按账户统计，覆盖该账户的所有线程。可通过 `usedTokens` 将初始值设为已消耗的数量。

默认的内存账户存储与智能体的生命周期相同。每个账户在每个计费周期保留一行记录，包括过去的月份。预留过期不会清除余额。对于长期运行的服务，请使用支持事务的存储，并在制定保留策略时考虑延迟结算。参见[服务器示例](http.md#share-one-agent)，每次运行时都要提供 `budget.store`。

## 每个用户的配额

在已验证的路由中加载当前额度。在每次轮转、审批和恢复时使用相同的服务器函数。在查询失败时停止。省略 `budget` 可在没有账户限制的情况下运行。

```ts
const plan = await subscriptions.current(member.id);
const budget = {
  store: transactionalStore,
  accountId: JSON.stringify([tenant.id, member.id]),
  monthlyTokens: plan?.monthlyTokens ?? 0,
};
const turn = await agent.run(message, { scope, context, budget, limits: { maxSteps: 3 } });
```

默认账户遵循整个对话范围。稳定的账户 ID 在存储和会员变更中保持相同的余额。在多个流程中共享交易存储。将命名账户保留在其原始 ID 和存储中。

只有支持事务的账户负责结算用量。可选回调 `modelHistory.record` 负责记录模型统计数据。即使回调失败，已经结算的轮次仍会保留回答、跟踪记录和用量。请在回调中报告统计故障。使用稳定且唯一的计费键，仅向获授权的用户公开总计。将 `budget.store` 配置为跨进程共享的事务存储。已存储的用量与 `usedTokens` 取较大值。开始新聊天不会重置支出。

例如，在从120,000开始、持续300个轮次的游戏中，公共字段的值为：

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`、`thread.run()` 和已完成的流式运行都会返回相同的余额和详细用量。余额等于上限减去已结算用量，最低为零。尚未结算的预留只影响是否允许新请求。

如果每个请求都创建一个智能体，请在每次请求时提供可信的当前 `usedTokens`（包括零），或使用共享的事务存储 `store`。仅靠快照无法协调并发请求，也无法在出错后持久保存费用。多个工作进程应使用共享存储，并传入经过验证的 `scope`。存储的用量与传入的用量取较大值。切换作用域可开始使用新配额。对话记忆仅限于已获授权的对话。

按 UTC 自然月计费时，`{ monthlyTokens: 500_000 }` 会保留自动跨月重置功能。期初余额仅适用于第一个月。两种选项使用不同的存储键。要预留全额或设置美元上限，请使用 `monthlyBudget`。若要在月度预算下限制生成的输出，请在运行时设置 `limits.maxOutputTokens`。

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model: Object.assign(model, { modelHistory: history }), tools });
const turn = await agent.run(message, { budget });
```

在发布重新导出预算实例的TypeScript库时，将已导出的变量标记为`ReturnType<typeof monthlyBudget>`，以便其声明使用公共导入路径。

在同一作用域的多轮对话中复用这些对象。默认存储位于内存中。共享配额时须实现原子操作 `BudgetStore.update`。计费按 UTC 自然月划分。预算存储将已结算的 `usd` 持久化为非负十进制字符串。请用 `usd: "0"` 初始化空账户。准入检查会精确计算已结算费用与未结算预留额度之和，并与配置的上限比较。按美元准入须同时提供 `monthlyUSD` 和正值 `reserveUSD`。实际费用可能超过预留金额。若有未定价的用量，该周期内将不再接受按美元计费的新请求。

## 弃用的预留额度

内置配额和 `monthlyBudget` 默认预留额度 15 分钟。请将 `holdTtlMs` 设为大于单轮最长预期时长的正整数。每个预留记录都包含`createdAt`和`expiresAt`这两个数值，单位为Unix毫秒，同时还会记录token和金额等信息。使用同步的时钟系统。对账户的下一次预留或快照操作会自动删除已过期的预留记录。无需在后台执行任何任务。

预留到期只会释放额度，不会取消任务。即使额度已被重新使用，延迟结算仍将按实际用量计入原账户和原周期。重复调用同一授权的 `settle` 会共用一个 Promise。延迟完成的任务可能导致用量超限。若工作进程在报告用量前退出，或结算失败，请与服务商记录对账。外部预留适配器自行管理过期和去重。

## 模型用量与审核决策

将 `modelHistory()` 传递为 `model.modelHistory`，以按难度和模型收集生成token、成本和审核次数。保留 `history.snapshot()` 并将其传递回 `modelHistory(snapshot)` 以恢复。审核员决定是否接受生成。独立衡量任务成功率。这些统计数据不会更改所选模型或覆盖已配置的价格。

使用 `agent.threads({ conversations })` 共享历史记录。除了 `limitTokens`，还要通过 `budget.store` 提供支持原子操作的 `BudgetStore`。预留时可以向 `reservedTokens` 返回 `outcomes`（初始值为 `{}`）。此时存储会收到第五个结算参数，其中仅包含本轮的统计数据。请在结算用量的同一事务中调用一次 `mergeOutcomes`。

路由器永远不会选择低于所需级别的选项。对于OpenRouter目录，每个提供商会将其缓存一小时，同时会排除那些需要固定费用以及没有工具支持的模型。此外，还会在价格可用时读取缓存中的价格信息。

每一个被返回的分类器、生成过程、压缩处理以及审查样本，都对`usage.totalTokens`有贡献。下面有一个例子来说明这一点：

| 阶段 | 结果 | Token 数 | 累计用量 |
| -------------------- | ------------------------------------------ | -----: | ------------: |
| 分类 | 以常规方式开始 | 40 | 40 |
| 常规生成 | 两项当地提出的提案在审查之前就被否决了。 | 120 | 160 |
| 推理生成 | 提出了一个查询方案 | 180 | 340 |
| 操作审核 | 接受并执行一次即可。 | 50 | 390 |
| 推理生成 | “12瓶”的草稿 | 90 | 480 |
| 回复审核 | 接受 | 40 | **520** |

`usage.calls` 列出了阶段、模型、token和可用成本详情。每次调用首先使用报告的美元成本，包括零。AI SDK 路径读取网关和提供商元数据和原始使用情况。Workers AI 还可以使用该响应中的日志 ID 查询费用。当金额不可用时，运行时会从 OpenRouter 目录中估算，然后退回基于模型 ID 的可选 `model.rates`。要仅使用您自己的估算，请禁用目录定价。将 `input` 和 `output` 设置为每百万token的美元。包括 Jev 的模型 ID。设置 `cachedInput` 用于折扣的缓存读取。只有在报告的输入次数内有效的缓存命中才会收取此费率。如果任何样本既缺少成本又缺少计算成本的足够数据，则整个轮次的 `usage.cost` 将变为 `null`。已知的样本成本仍然可见。

当价格信息可用时，路由器会比较那些难度与Jev所设定的难度相当的模型。如果单价都没有上涨，而至少有一个单价的确下降了，那么路由器就会选择那个模型。每个模型的可选权重为`successRate`（范围从0到1，默认值为1），这个权重用于比较两个模型的性价比。该权重可以根据用户的评估结果来设定。如果权重为0，那就表示没有成功的案例。如果价格信息缺失，或者输入成本与输出成本之间存在权衡，那么就会保持原来的选择不变。重试次数仍然可以不断增加。不过，所报告的收费情况不会受到这种调整的影响。

```js
const agent = createAgent({ model, tools });
const turn = await agent.run(message, {
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

对于受管理的对话，`reserve` 返回 `{ reply: Response }` 以拒绝，或返回 `{ settle: async usage => ... }` 以接受。拒绝会跳过推断和历史记录更新。`turn.toResponse()` 将转发该宿主提供的响应，因此请将其内容安全保存给客户端。如果同时设置了 `limits.maxTokens`，则适用两个转折限值中的较小者。即使在失败或取消时，运行时也会确定观察到的使用情况。拒绝数值型 `budget` 值。

对于文本处理工具来说，如果工具出现异常或存储失败，那么就会返回失败的结果[RunResult](api.md#completion-and-recovery)。不过，系统仍然会保留所观察到的使用情况以及结算结果。如果结算失败，那么余额就会变得不确定。在重试之前，需要先与账户进行核对。如果传输过程在报告使用情况之前就失败了，那么一些费用信息可能就无法被记录下来。宿主负责处理配额分配、数据持久化以及结算工作。

两种模型连接均可使用 `@agent-inside/core` 中的 `reservedTokens`。传入 `store`、`scope`、`period` 和 `limitTokens`。要预留固定额度，请设置 `maxTurnTokens`。否则运行时将根据输入、工具、步数上限和 `maxOutputTokens`（默认 2,400）估算临时预留额度。该估算用于并发控制。请通过 `limits.maxOutputTokens` 限制生成的输出。用同一笔预留结算报告的用量。辅助函数将 `store.reserve(scope, period, estimate, limit)` 和 `store.settle(scope, period, id, tokens)` 绑定到同一笔预留。存储返回预留 ID、繁忙状态或达到上限的状态。若要在响应中包含 token 报告，请从 `settle` 返回 `{ usedTokens }`，其中包含同一事务中的累计用量。返回 `void` 则不公开余额。宿主负责管理日历、事务安全和未结算预留的过期机制。

### 持久化令牌预留记录

对于支持事务的 token 台账，请从 `@agent-inside/core/structured` 导入 `createReservationStore<Scope>({ update })`。在 `update(scope, period, change)` 中锁定该账户，然后等待 `change(account)` 的结果。使用 `{ tokens: 0, reservations: [] }` 来创建新的账户。保留已修改的账户信息，并返回回调结果。如果失败，则撤销所有更改。在新建的账户中，需要包含 `outcomes: null` 或 `outcomes: {}`，以便累积模型统计信息。如果只需要存储费用和预留信息，则可以省略该字段。

预留额度在 120 秒后释放（可通过 `holdTtlMs` 配置）。默认情况下，预留记录会保留在该行中直至结算，确保延迟费用也只计入一次。未解决的预留记录可能在计费周期内累积。若要控制行大小，请传入 `change(account, { save, take })`。下一次预留会在同一事务内将已过期的预留记录移至 `save(holds)`。按作用域、周期和预留 ID 标识回执。`take(id)` 必须原子地移除匹配的回执，且只能返回一次 true。在结算或显式对账前保留未解决的回执，并将其与有效预留分别计数。前台轮次可以用掉最后一个 token。若要在估算值外留出余量，请将 `'background'` 作为预留调用的第五个参数传入。

### 追溯费用来源

请检查 `turn.usage.calls` 中的每一项服务器端数据。token的数量及其价值是由不同的来源来确定的。

| 字段 | 被报告/被记录 | 估计 | 未知 |
| --- | --- | --- | --- |
| `usageStatus` | 提供商的数量 | 显式适配器估计值 | 计数不完整或缺失 |
| `costStatus` | 提供的费用 | 费率计算 | 无法使用的价格 |

显式报告零是有效的。若 token 用量报告不完整，公开的 `usage.totalTokens` 将为 null，HTTP 回复和完成事件中也一样。每次调用的记录和内部结算台账仍会保留已知计数。计算或显示剩余额度前，请先检查是否为 null。若有合理的 token 数量估算，请注明是估算值。`cost` 只记录实际费用。即使 token 数量是估算值，实际费用仍然有效。运行时不会根据字符数猜测 token 数量。报告值和估算值都计入限额。若有任何费用未知，本轮费用将为 null。月度存储保留已知费用，并递增 `unpriced`。设有美元限额的账户将无法继续预留额度，直到宿主核对并补齐缺失的费用。设有 token 限额时，若计数未知，运行时将不再接受模型调用。内置 token 账户会设置 `incompleteTokens`，并阻止新的额度预留，直至宿主完成对账或进入下一周期。对于只接受数值结算的存储系统，当总额未知时，运行时会保守地至少按原始预留额度结算。请在提供商端设置上限以控制费用。

在持续升级的过程中，不要使用包含`createdAt`的语句来保留旧版本的工作流程。即使资源被释放了，也仍然需要继续处理这些流程。在回退到无法读取存档收据的版本之前，必须先关闭那些负责处理这些流程的进程。

### 测试已注册的查询

使用 [工具目录](tools.md) 使用信誉良好的服务进行注册读取的练习。

### 跨设备协调回复

每份打开的对话记录都应使用一个来自 `@agent-inside/core/context` 的 `createReplySession(onActive)`。在该会话上调用 `run({ question, id }, { acquire, answer, release })`，传入问题 ID 和新的回复 ID。宿主必须以原子方式认领这对 ID，并以同一对 ID 持久化回复。只有确认取消时，`answer` 才应返回 false。结果不明确的写入要保留在发件箱中，并按 ID 对账。作用域改变时调用 `close()`。加密、过期处理和跨设备加锁仍由宿主负责。

## 按尝试记录用量

在服务器上读取 `result.usage.entries`。每条不可变记录都包含逻辑 `runId` 和唯一的 `id`。按记录 ID 去除重复投递。恢复时可复用运行 ID 并执行新任务。重复收到回执不会增加工作量。

- 模型记录用阶段作为指标，例如 `model.generate`，单位为 `token`。使用 `status: 'unknown'` 时，数量为已知下限，未报告计数时为 null。求和前请先检查状态。详细的 token 用量明细保留在 `usage.calls` 中。
- `tool.dispatch`表示有一次尝试调用工具处理器的行为，其中包括那些需要等待批准才能执行的请求。重新播放缓存中的读取操作并不会产生任何新的调度任务。仅仅查看调度次数，并不能确定是否真的发生了成功的写入或计费操作。
- 如果有的话，模型中的成本会包含以美元表示的数值，以及该成本的当前状态。如果成本信息缺失，则表示该成本没有定价。而“`"0"`”这样的明确数值则意味着该成本为零。

预留操作会直接从账本中完成。观察者的可用性和是否读取流并不会影响费用的产生。公共的HTTP响应中并未包含相关记录。

## 组合限制

在实施存储管理时，需要确认您的预算所使用的更新合同是什么。

| 选项 | 事务必须持久化的内容 | update 的返回值 |
| --- | --- | --- |
| `budget.store` | 账户被`change(account)`突变了。用`{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`初始化缺失的行。 | `change` 返回的值 |
| `createBudget({ store, limits })` | 透明的`snapshot`由`change(previousSnapshot)`返回。通过`undefined`处理缺失的行。 | 返回的 `result` |

按键串行执行更新。在返回结果之前进行提交操作，并且在出现故障时能够保留之前的状态。

每个受信任的账户只能使用一个预算。根据这一政策，在进行推理之前，两个配额都会被保留下来。

```ts
import { createBudget } from '@agent-inside/core';

const budget = createBudget({
  scope: 'team-42',
  limits: [
    { metric: 'tokens', period: 'month', limit: 500000, reserve: 10000 },
    { metric: 'tool.dispatch', tool: 'reserve', period: 'day', limit: 20, reserve: 1 },
  ],
});
```

每次运行都传入 `budget`。即使最终没有使用工具，每项限额也必须留出足够的预留空间。每次调度均计为一次尝试，包括发出确认请求。稍后批准时，系统会以原子方式额外计入一次调度，不预留模型用量。拒绝不消耗调度次数。

周期使用UTC或`lifetime`作为时间单位。成本限制则使用美元作为计量单位。尺寸预留则针对预期最大的运行时间进行设置。在工作开始之后，供应商可以报告比预计的更多数据。对于未知的消费情况，后续的预留将不再适用该指标。默认情况下，暂停状态会在15分钟后失效。如果结算时间较晚，则仍按照原来的周期来计算费用。只有在没有开始工作的情況下，才需要手动释放资源。

默认存储仅在单个进程中有效。若要共享配额，请提供 `BudgetPolicyStore`，按作用域串行处理更新，并以原子方式提交返回的不透明快照。各次请求的账户作用域须保持稳定。自定义额度预留不能与执行检查点同时使用。

同时使用中断和预留适配器时，请转发完整的预算和授权。预算必须提供 `approval.scope` 和原子操作 `approval.admit(name)`。授权必须提供 `admitTool(name)`，以限制每次运行中的调度次数。内置策略提供这三项功能。待审批操作不能转移到其他预算作用域。
