---
title: "运行选项"
sourceRevision: 0486cc8f75bd70a0a9d2add5c9304489c26b2c23a17672568ec9539f9e1ba2c2
---

预订页面的查询可能比后台报表需要更短的超时时间。先为智能体设置默认值，再为该页面缩短时限。完整配置见[通过类型检查的示例](invocation.mts)。

## 设置全局上限并按请求收紧

```ts
const agent = createAgent({
  model,
  tools,
  limits: { maxSteps: 5, maxTokens: 10000, maxRetries: 1, timeoutMs: 30000 },
});

const turn = await agent.run(message, {
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` 仅适用于一次调用。每个字段都采用更严格的配置值。`budget` 负责累计账户、额度预留和结算。`signal` 允许从外部取消。切勿将不可信的 JSON 复制到这些选项中。请在服务端确定账户和上限。

| 限制/约束 | 真正重要的东西 |
| --- | --- |
| `maxSteps` | 包括草稿、修改以及重新传输等步骤在内的整个生成过程。 |
| `maxTokens` | 可以跨分类、生成、审核和压缩环节进行访问。如果某个操作被禁用，那么该模型的相关功能将无法正常使用。最后，如果某个操作超出了允许的阈值，那么该操作将会被全额计费。 |
| `maxOutputTokens` | 每代提供商的容量限制，包括生成摘要信息。自定义的直接传输方式必须声明并实现相应的支持功能。 |
| `maxRetries` | 在可重试的生成失败情况下，会尝试进行恢复操作。默认情况下，会进行这样的操作。如果设置为零，则不会进行任何恢复操作。不过，这些修正措施仍然会被计入总步骤数之中。 |
| `timeoutMs` | 合作项目的截止日期在排队之前就开始了。第一个到达的参与者或取消预约的参与者将获得优先机会。 |

为了比较不同的提供方，需要设置相同的显式参数`maxSteps`。默认的生成次数会因执行路径的不同而有所差异。如果一个工作流程需要读取两个数据源，然后再生成一份答案，那么至少需要进行三次生成尝试，因为每次读取操作都需要分别进行处理。而修正操作则可能需要再进行一次尝试。并行读取操作可以在各个步骤完成后同时进行。这些步骤是按顺序执行的，同时也会消耗一定的令牌资源。

步数、输出上限和超时时间都必须是正的安全整数。超时时间还必须在有符号 32 位计时器的范围内。有关正整数 `maxParallelReads`，参见 [并行读取](execution.md)。其他限额允许为零。在启动时或每次请求中使用 `limits.maxSteps` 和 `limits.maxTokens`。位置错误的限制会在推理前被拒绝。限额不会扩大金额更小的预留。取消不能回滚写入。即使处理程序忽略信号，运行时也会等待剩余任务和结算完成。请将信号传给下游操作。应用工具中与本次运行无关的模型请求不计入运行时用量。

## 获取带类型的结果

```ts
const output = z.object({
  wines: z.array(z.object({ name: z.string(), remaining: z.number() })),
});

const turn = await agent.run('Which wines are low?', { output });
if (turn.finishReason === 'completed') {
  for (const wine of turn.output.wines) console.log(wine.name, wine.remaining);
}
```

同样的模式也适用于 `thread.run`，而且 `runStreamed` 两种方法都适用。使用检查点运行的模式时，只能接受文本格式的数据。而通过审批模式则可以支持类型化的输出。对于 Draft 2020-12版本，建议使用可信的标准模式验证器，并配合使用标准 JSON Schema 输入转换器。在 4.x 版本中，Zod 4.5.4及更高版本同时支持这两种模式。使用 Valibot 时，需要将 `output: toStandardJsonSchema(schema)` 从 `@valibot/to-json-schema` 中传递进来。如果缺少相应的转换器，那么在调用模型之前就会出现错误。

工具的输入使用的是相同的合同格式。需要提供一个对象模式，并且转换后的参数仍然保持对象形式。无论是聊天界面还是MCP，都会在转换之前对字段进行验证。处理程序会接收经过验证的值。例如，`inputSchema: toStandardJsonSchema(v.strictObject({ sku: v.string() }))`会拒绝那些多余的字段。由于确认后的操作会在发送之前再次验证输入数据，因此需要使用确定性转换方式。运行时会将模式传递给模型，在审核之前对JSON进行验证，然后只返回被接受的处理后的值。无效的候选值会被丢弃。在失败的情况下，不会产生任何部分输出。异步验证和转换在审核之前进行，因此要确保它们不会产生任何副作用。语义审核会对比模型的候选值与相关证据。所有的转换都由应用程序自己负责处理。

在服务器上，一个经过处理的RunResult对象会同时保存原始文本和解析后的输出结果。如果操作成功，则需要明确指定要公开的JSON内容。对于流式传输的查询结果来说，同样适用这一规则。

```ts
if (turn.finishReason === 'completed') {
  return turn.toResponse({ serialize: ({ wines }) => ({ count: wines.length }) });
}
return turn.toResponse();
```

从 `serialize` 同步返回 JSON。在调用 `toResponse()` 之前，请等待所有异步操作完成。所选的值会被存储在 `data` 中。运行时会在 `meta` 中记录公共会计信息以及线程 ID。普通文本、错误和中断事件仍会保持原有的处理方式。请求处理程序会使用配置的回复格式。所有返回的值都必须是简单的 JSON 类型。未定义的对象字段会被忽略。响应数据本身以及数组元素必须被明确定义。日期需要被显式转换为字符串格式。对于应用程序自定义的终端操作，请使用 [有组织的回复](structured.md)。

对于具有`output`模式的[聊天操作](conversations.md#actions-and-existing-tools)，请从工具的`reply`函数中获取匹配的JSON，例如`reply: result => JSON.stringify({ remaining: result.quantity })`。运行时会直接验证这段文本的有效性。

## 观察单次生命周期

`stage.completed` 报告了每个模型的尝试结果。`tool.completed.status` 能够区分失败和成功的情况。某个暂停过程以一次 `run.completed` 事件作为结束，该事件的状态为 `interrupted`。只有经过验证的 RunResult 及其 HTTP 投影结果才包含相关的中断信息。更多信息请参考 [事件/事情](api.md#observing-a-run)。

### 调度前的决策

每批提案被拒绝时，服务端 `onEvent` 只收到一次 `tool.rejected`，其中仅含运行 ID 和原因。原因包括工具不可用、参数无效、多次调用、审核拒绝及预算耗尽。客户端看不到名称或输入。调度后发生的失败使用 `tool.completed`。若某次失败无法可靠计数，`turn.usage.calls` 中会包含 `usageStatus: 'unknown'`。部分计数代表下限。缺失计数按零计入总数，但不表示请求免费。总数包含重试和适配器显式提供的估算值。参见 [使用情况和成本来源](usage.md#read-the-provenance-of-a-charge)。

## 委派公开查询

从 `@agent-inside/core` 导入 `asTool`，父智能体即可向只读智能体单独提问。

```ts
const inventory = createAgent({ model, tools: { stock } });
const concierge = createAgent({
  model,
  tools: { inventory: asTool(inventory, { description: 'Look up public stock by SKU' }) },
});
```

请显式指定不依赖私有服务的公共 Read 工具。子代理只接收选定的消息和父代理的取消信号，不接收对话、附件、凭据或应用上下文。子代理返回经审核的文本作为证据。仅委派允许子代理的模型提供商查看的问题。

父代理仅预留和结算一次用量。每次子代理尝试保留自己的计费 ID，并向观察者报告父级和根级 ID。token 和超时限制取更严格的值。调度额度包含子代理工具。包含委派的运行会串行执行读取，最多调用三次子代理，且只允许一层委派。子代理不能有自己的预算、授权、模型历史或存储。持久化执行和独立的 MCP 绑定均拒绝此类委派。

### 委派需要批准的操作

让子智能体为单个可移植 Action 提出参数。父智能体负责持久化审批流程。两个目录必须使用相同的操作名称。

```ts
const stock = createAgent({ model, tools: { reserve } });
const parent = createAgent({
  model,
  tools: { reserve: asTool(stock, { action: 'reserve', description: 'Reserve stock' }) },
  storage: { conversations },
  execution: { interrupts: true, version: 'stock-v1' },
});
const thread = parent.startThread({ scope: [userId] });
const result = await thread.run('Reserve one bottle of red');
```

使用与`withLock`共享的存储资源。设置`approval: 'required'`，并为`preview`提供修订记录、摘要以及相关变更信息。只有经过人工审批的操作才能授权子节点进行写入操作。对于经过认证的父节点，需要在委托选项中包含`permissions`。子节点无法获得父节点的服务，包括恢复和协调功能。只使用那些能够处理目标数据的操作，而无需依赖这些服务。

向用户以及[继续运行父线程](execution.md)展示确认信息，让他们了解自己的决定。新的工作人员可以以相同的身份重新打开那个线程。在尝试进行写入操作之前，系统会再次检查访问权限以及具体的命令。在恢复运行时，不会运行任何模型。使用幂等性密钥，并实现`reconcile`，以应对不确定的结果。每当子合约发生变化时，都需要更新父执行版本。这种模式排除了检查点、嵌套委托以及MCP绑定功能。

### 委派与共享工具

请将业务工具保存在共享的地图中。只有将 `asTool()` 添加到代理的副本中才有效。`bindTools` 和 MCP 都会拒绝使用代理，因为它们需要由父进程来执行。

```ts
const tools = { stock };
const agent = createAgent({ model, tools: { ...tools, wine: asTool(wineAgent, { description: 'Search wines' }) } });
const mcp = createMcpServer({ name: 'inventory', version: '1', tools });
```

子智能体的 `run.completed` 事件会报告结束原因。委派失败时，父智能体的工具会报告 `failed`、`cancelled`、`max_steps` 或 `budget_exceeded`。异常消息不会对外公开。
