---
title: "运行选项"
sourceRevision: 4e68b7ae64d684201fc4b00b5d31518e1b0f62492991e45326dc9323f43af296
---

预订界面中的查询可能需要比后台报告更短的期限。请为当前请求设置限制，并在应用中实施 [用户限额](usage.md#per-user-allowances)。完整设置见 [经过类型检查的示例](invocation.mts)。

## 设置单次运行的限制

```ts
const agent = createAgent({ model, tools });
const defaults = { instructions: 'Report exact counts.', onEvent: observe };

const turn = await agent.run(message, {
  ...defaults,
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` 作用于单次调用。`budget` 管理累计账户、预留和结算。`signal` 允许外部取消。请勿将不可信 JSON 复制到这些选项。账户和上限应由服务器推导。

| 限制 | 计数范围 |
| --- | --- |
| `maxToolOutputBytes` | 分页前工具响应的字节上限。 |
| `maxSteps` | 生成尝试，包括草稿、更正和传输重试。 |
| `maxTokens` | 控制分类、生成、审核和压缩的准入。零禁用模型工作。最后一个进行中的响应可能超过阈值，仍按全额计费。 |
| `maxOutputTokens` | 提供方每次生成的上限，包括摘要生成。自定义直连传输必须声明并实现支持。 |
| `maxRetries` | 可重试的生成失败所允许的恢复次数，默认为一次。零禁用传输恢复。审核更正仍计入步数。 |
| `timeoutMs` | 从排队前开始计算的协作式截止时间。截止与调用者取消以先发生者为准。 |

所有提供方默认允许五次生成尝试。设置 `maxSteps: 0` 可跳过模型调用。上限为 4,294,967,295。先读取两个来源再撰写回答时，若每次读取单独提出，至少需要三次生成尝试。更正可能再占用一次。并行读取可在逐一审核后并发执行。这些审核按顺序运行，也消耗 token。

输出上限和超时均为正安全整数。超时必须适用于 32 位有符号计时器。正整数 `maxParallelReads` 见 [并行读取](execution.md)。`maxToolOutputBytes` 至少需要 128 字节。每个请求使用 `limits.maxSteps` 和 `limits.maxTokens`。位置错误的限制会在推理前被拒绝。限制不会提高较小的预留额度。取消无法回滚写入。即使处理程序忽略信号，运行时仍会等待未完成的工作和结算。请将信号传给下游操作。应用工具内部无关的模型请求不计入运行时用量。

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
