---
title: "Agent API"
sourceRevision: e46eb16730b685b51cae8e71a15206bce69f959956adf68c6a3089ef5f6910a7
---

可运行示例请参阅 [首次对话](README.md#ask-about-a-table)。签名和参数见 [Core 参考](reference/core/@agent-inside.core.md)，所有公开导入项见 [API 索引](reference.md)。本页说明如何注册工具、运行一个轮次并读取结果。

## 一次注册

直接连接时从 `@agent-inside/core` 导入 `createAgent`，包括 [Chat Completions](providers/chat-completions.md)、自定义传输和 Workers AI。根模块还导出 `AgentOptions` 和 `Provider` 类型。仅使用一个 [AI SDK 模型](providers/README.md#ai-sdk) 时，保留根工厂并传入 `model: aiSdk(languageModel)`。使用托管工具或分层路由时传入 `model: aiSdk(provider, models)`。预设包含默认层级。

依赖注入请使用 `@agent-inside/core` 中的 `type InventoryAgent = AgentOf<typeof options>`。使用 `satisfies` 检查配置字面量，避免拓宽工具名称或执行标志的类型。

`AgentInput`可以接受文本或[已排序的内容部分](client-input.md)。每次调用都会启动一个运行过程。一个线程会绑定到一个所有者，并负责处理相应的对话内容。`RunResult`则负责报告该运行过程的结果。

一次运行对应一次调用。一轮对话是一起保存到历史中的问题和回答。`StreamedRun` 公开 `RunEvent` 值。读取最终的 `event.result` 或等待 `stream.result`。服务器端 `AgentEvent` 观察者只收到状态和用量数据。对于界面，通过 `handle` 的第二个参数传入私有服务。

在工具使用服务的位置声明服务。例如，将处理程序标注为 `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`。智能体从注册表推断所需上下文和工具名称。运行时传入服务。参见 [带类型的审批示例](invocation.mts)。

两个方法也都接受已验证身份的 [Fetch 请求](http.md) 作为首个参数。在应用中验证 [自定义请求体](screen.md)。普通文本智能体可直接返回 `turn.toResponse()`。已完成的 [结构化结果](invocation.md#get-a-typed-result) 需要序列化函数。

### 模型审核

Core 审核拟议操作、回答和对话摘要。请通过应用的执行记录确认预订。授权、必要的人工审批、模式验证和预算限制各自独立生效。

## 创建智能体

对于 [直接连接](providers/README.md)，请先用 `createAgent({ model, tools })`。将每个操作名称映射到一个 [工具](conversations.md#actions-and-existing-tools)。只需创建一次智能体，每次运行时绑定当前调用者。

| 方法 | 返回值 | 使用场景 |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | 开始聊天或提供已保存的 ID |
| `agent.runStreamed(message, options?)` | `StreamedRun` | 实时观察进度并等待最终结果 |
| `agent.startThread({ scope }?)` | `Thread` | 保留使用新 `id` 的句柄 |
| `agent.resumeThread(id, { scope }?)` | `Thread` | 绑定已保存的 ID，在下次运行时检查所有权 |
| `thread.run(message, options?)` | `Promise<RunResult>` | 使用句柄的所有者和 ID 继续 |
| `thread.runStreamed(message, options?)` | `StreamedRun` | 继续并接收进度事件 |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | 使用带版本的可移植操作。[批准或拒绝已保存的操作](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | 启用检查点时。[恢复已保存的运行](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | 启用检查点时。丢弃符合条件的读取检查点。 |

配置 `storage.conversations` 后，请在创建或恢复线程时，或每次直接运行智能体时，提供由服务器推导的 `scope`。线程 ID 用于选择对话，作用域标识谁可以使用它。

使用 `satisfies AgentOptions` 保留工具名称。通过 `agent.threads({ conversations })` 关联持久化历史。需要该存储的每个请求都要使用返回的句柄。

## 已认证的智能体

应用负责验证调用者身份。在服务器端提供 [可信上下文和作用域](http.md#per-user-tool-permissions)。每个工具用自己的 `enabled` 谓词确定是否可用。

另一个独立的 MCP 服务可以使用来自 `@agent-inside/mcp` 的 `AuthenticatedMcpServerOptions<typeof tools>`。该服务的认证过程需要验证 bearer 凭证。仅依靠应用内的会话策略是无法完成这一过程的。

## 运行选项

运行、流式传输、恢复或继续时，用 `ephemeral: { screen: 'inventory' }` 传递最多 16 KiB 的 JSON 数据。只有生成及其审核会收到这些数据。每次调用都要重新传入。历史、摘要、检查点和事件不会直接存储这些数据，但模型可能将其复制到保存的回答或工具参数中。请将机密信息保留在私有的 `context` 中。

恢复审批或检查点时，使用相同的预算账户。恢复读取会计量新的模型调用。

发送一个非空字符串。运行时恢复历史。TypeScript 根据已注册工具推断工具名称和所需的服务上下文。线程句柄只接受其所有者的作用域。每次运行都要提供访问依据、服务和取消信息。将它们传给构造函数或在线程句柄上设置预算，都会在调用任何模型或工具之前抛出异常。

| 选项 | 默认值 | 含义 |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | 新 UUID | 仅限智能体。按聊天保存已完成轮次的 ID。 |
| `scope` | 本地非持久化聊天可省略 | 配置对话存储或持久化执行时必填。请使用 `[tenantId, userId]` 等可信 ID。 |
| `context` | 无服务 | 私有对象，或返回当前上下文或 null 的函数。工具类型要求上下文时必填。 |
| `budget` | 无 | 为每次运行提供 token 额度。使用 `{ limitTokens, usedTokens, accountId }` 共享余额。 |
| `limits` | 运行时默认值 | 本次调用的 [收紧步数、token、重试、输出或超时限制](invocation.md)。 |
| `output` | 文本 | 提供带 JSON Schema 输入转换器的 Standard Schema，以获得 [带类型的结果](invocation.md#get-a-typed-result)。 |
| `instructions` | 无 | 本次调用的可信指令。 |
| `onEvent` | 无 | 观察本次调用的事件。 |
| `signal` | 不取消 | 传入请求或中止控制器提供的 `AbortSignal`。 |

[预算](usage.md) 还可指定 `maxTurnTokens`、事务性 `store`、[`holdTtlMs`](usage.md#abandoned-reservations) 或 `monthlyTokens` 来替代 `limitTokens`。无账户 ID 时，每次运行的额度沿用所有者作用域。使用同一个非空 `accountId` 共享余额。更改对话 ID 绝不会重置账户。

切勿将用户提供的 JSON 展开到运行选项中。应在服务器端确定权限，并在各工具内部执行访问检查。见[许可的变更](http.md#per-user-tool-permissions)。

### 不使用对话历史运行

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

省略 `threadId` 即可开始对话。如果希望继续对话，可以传递一个现有的ID。如果只进行一次请求，可以传递 `null`。该代理可以跳过对话中的锁定机制，同时还能进行读写操作。同样的权限、所有者要求、限制以及使用统计信息等仍然适用。最终的结果包含 `threadId: null`，而响应中则省略了 `X-Thread-Id`。中断和执行检查点需要有一个线程来负责。存储的线程处理程序始终会保留自己的身份。

## RunResult

用 `turn.finishReason` 收窄 `RunResult` 的类型。成功后，从 `turn.text` 读取回答。应用专用的终止对象见[有组织的回复](structured.md)。

| 字段 | 契约 |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text` | 被接受的答案，或者英语中的“失败消息” |
| `runId` | 服务器端执行ID。请将其用于[检查点恢复](execution.md)中。 |
| `output` | 仅在完成 [带类型的运行](invocation.md#get-a-typed-result) 之后，才得到有效的结果。 |
| `threadId` | 本次尝试使用的ID无效。如果第一次尝试失败，则不会保存任何对话记录。 |
| `usage` | 此次运行的 `totalTokens` 和以美元计的 `cost`（两者可分别为空），另有每次推理的 `calls` |
| `budget` | 可选的结算后操作：`limitTokens`、`usedTokens`和`remainingTokens` |
| `trace` | 服务器端路由决策、调用、审核以及工具相关操作 |
| `errorCode` | 本轮失败时返回的机器可读错误码。可在[应用中翻译错误消息](http.md#translate-assistant-errors)。 |
| `toResponse()` | 包含 [客户端字段](http.md#share-one-agent) 或 HTTP 错误的信息响应 |

请分别阅读`turn.usage.inputTokens`和`turn.usage.outputTokens`的内容。如果任何一项的计数缺失，那么总数就会偏离`null`这个数值。在将所报告的各项数值合并成完整的账单之前，请先检查每一项中的`usageStatus`数值是否正确。

## 完成与恢复

| FinishReason | 值 | 该做什么呢？ |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| 已完成 | `completed` | 显示答案，同时保留该ID。 |
| 已中断 | `interrupted` | 显示`turn.interrupt.summary`，保留线程ID，并收集明确的决策结果。 |
| MaxSteps | `max_steps` | 请寻求进一步的说明或确认步骤的界限。 |
| BudgetExceeded | `budget_exceeded` | 在再次尝试之前，请先检查剩余的资金情况。 |
| 已取消 | `cancelled` | 停止显示进度信息，同时记录已经完成的工作。 |
| 错误 | `error` | 请检查 `errorCode` 的值，例如 `thread_not_found`、`unavailable` 或 `internal_error`。 |

已完成和已中断的运行都会保存状态。写入时请使用幂等键，并[核对不确定的结果](confirmation.md#reconcile-an-uncertain-write)。预留请求被拒绝时可能没有余额信息。结算失败时会保留已观测到的用量，但无法确认余额。请与存储中的记录核对。

无效的配置、格式错误的ID、未知的工具名称以及格式错误的预订信息都可能导致错误。这些集成错误应该与RunResult的失败情况分开处理。如果ID的格式正确，但属于错误的范围，那么会返回`thread_not_found`。切勿在不属于该范围的ID下再次尝试该请求。

## 流式传输

在验证调用者的身份并限制请求大小之后，将传入的POST请求直接传递给您的代理服务器。同时，可以自行选择请求的处理方式。

```ts
// JSON
return (await agent.run(request)).toResponse();
```

```ts
// 服务器发送的事件
return agent.runStreamed(request).toResponse();
```

在客户端上，可以实时查看代理工作的进展。最终回复会在配置好的检查完成后才会出现。该流中不包含草稿文本或令牌的变更信息。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/api/chat' });
const result = await client.send(message, { onProgress: setProgress });
```

有关授权、会话存储和迁移的相关信息，请参考[HTTP](http.md)。对于结构化输出，需要向`toResponse({ serialize })`传递与完整轮次处理时相同的`serialize`函数。

### 在服务器上观察事件

请使用`events`进行自定义传递，或者使用[操控与取消](execution.md)。每次运行只能选择一个消费者，可以选择`events`或`toResponse()`。这两种方式都可以让`result`保持可用状态，而无需启动第二次执行。

```js
const { events, result } = agent.runStreamed(message, options);
for await (const event of events) {
  if (event.type === 'stage.started') console.log(event.stage);
}
const turn = await result;
```

每个事件带有尝试 ID（`runId`）、从 1 开始的 `sequence` 和以毫秒计的 Unix 时间戳（`timestamp`）。按序号排列同次尝试内的事件。流保留这些编号，缺号可能表示仅服务器可见的事件。恢复会启动新的尝试。使用 `usage.recorded.entry.runId` 汇总同一带检查点运行中各次尝试的费用。按 `entry.id` 去重。即使观察者失败或无人读取流，计费仍使用内部账本。

无效的消息以及格式不正确的线程ID会导致在执行之前返回错误。在这种情况下，迭代器只会返回`run.completed`，而服务器观察者则不会收到任何事件。而格式正确的未知ID则会被用于存储查询，并触发相应的生命周期事件。不过，这两种情况都不会触发任何模型的执行。

执行立即开始，可选择是否消费 `events`。有效的运行先发出 `run.started` 和进度事件，最后发出 `run.completed`，其中的 RunResult 与 `result` 相同。即使已完成，也要检查结束原因。若执行被拒绝，迭代器和结果都会报告失败。传入信号即可取消。最终事件含服务器诊断信息，切勿将其完整转发给浏览器。

## 观察单次运行

将 `onEvent(event)` 传给 `run`、`runStreamed` 或 `handle`。从同一入口导入只读可辨识联合类型 `AgentEvent`。每次接受的运行都有随机 `runId`。共享智能体上的并发运行可能交错。使用 `(runId, stepId)` 这一对值将进度与 `turn.trace` 关联。ID 仅用于诊断，不能作凭据。

| 事件 | 含义/意思 |
| --- | --- |
| `run.started` | 该任务已开始执行。HTTP阶段的解析和配置检查则不在该任务的执行范围内。 |
| `route.selected` | 最低难度和所选的模型层级。 |
| `stage.started` / `stage.completed` | 这是一次分类、生成、审查或压缩的尝试。完成过程包括确定状态、记录下所生成的token，以及当模型已知时，还需要处理与模型相关的内容。 |
| `review.completed` | 该审核步骤会将其评估结果与某个生成结果或摘要通过 `targetStepId` 进行关联。即使某个生成结果被拒绝，仍然会产生相应的成本。 |
| `tool.started` / `tool.completed` | 在验证和审核之后进行本地派发。包含内置的回复功能。状态显示包括已完成、已提交、需要确认、被拒绝、失败以及已取消等状态。 |
| `usage.recorded` | 仅限服务器。每次尝试调用模型或调度工具都对应一条不可变的用量记录。 |
| `run.completed` | 在解决方案实施之后，会有一个最终的状况报告，其中会包含所有的历史信息，包括失败和取消的情况。如果有的话，还会包含totalTokens以及稳定的errorCode状态信息。 |

`startedAt`是以毫秒为单位的Unix时间。`durationMs`则表示已经过去的时间。嵌套操作可以引用包含在其内部的工具，该工具可以通过`parentStepId`来标识。可以使用`tool.completed.status`来查看当前的Action状态。更多信息请参考[确认与续签](confirmation.md)。

观察者只能接收元数据。请确保模型名称和工具名称不包含任何个人信息。参数、提示文本、输出结果、线程ID、作用域以及异常详细信息都不会出现在观察者的事件信息中。进度信息与`runStreamed()`相匹配。可信的流在启动时会携带一个线程ID，而在成功或失败的情况下，则会返回相应的RunResult结果。HTTP和SSE则保持自己的数据格式。接收到头部信息并不意味着任务已经完成。

回调按照事件顺序同步执行。返回的结果无需等待即可处理。如果出现失败情况，可以单独处理。如果需要，可以在业务交易中加入快速的回调机制，并配置可靠的审计日志功能。授权相关的处理则应该由政策和工具来处理。使用`turn.usage`来进行会计操作。如果某个阶段失败了，而没有记录下相关的使用情况，那么观察到的token 数量可能为零。

### 在服务器上记录一轮对话

来自 `@agent-inside/core` 的 `summarizeRun(turn, imageUsage)` 返回 `completedTools`（按跟踪顺序去重的名称）、`model`（上次生成结果或 null）、`inputTokens` 和 `outputTokens`。可选的额外调用需要提供两项计数。未知计数传 null，跳过的调用传 undefined。未知计数只会使对应的总和变为 null。此报告不会更改 `turn.usage`、费用或预算结算。工具名称请保留在服务器端。

## 选择集成边界

| 入口 | 工具注册 | 准入 |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent` | 所有模型适配器均使用根模块的 `tool` 构建器。 | `budget: { limitTokens }` 或 [提供方特有的预留机制](providers/README.md) |
| [`run(request)` and `runStreamed(request)`](http.md) | 提供 JSON 或 SSE | 先验证身份并限制请求大小 |
| [`run(message, { output })`](structured.md) | 将相同工具用于带类型的回答 | 在应用中验证自定义请求 |

## 配置 TypeScript

该根节点仅使用 Core 作为直接提供者。需要从 `@agent-inside/core/ai-sdk` 中导入 `aiSdk`，以包裹 SDK 模型。同时，还需要在 Node HTTP 和 Buffer 类型的开发依赖项中包含相应的 `@types/node`。第一个对话的版本为 TypeScript 5.9、`strict` 和 `NodeNext`。

在启用 `exactOptionalPropertyTypes` 的情况下，AI SDK 6.0.220 报告了其声明文件中的通用工具类型错误。如果您的项目允许的话，`skipLibCheck` 会跳过声明检查，但仍然会对应用程序的类型进行检查。直接采用 `/structured` 的方式可以避免 AI SDK 的依赖关系，同时还能确保应用程序的声明符合所有要求。

[源码结构图](../../sdk/typescript/core/src/README.md) 展示了公共 API 与路由、执行、上下文和提供方模块的对应关系。

为了在一个独立的应用程序中尝试本地构建功能，请使用 [整理核心工作区](../../CONTRIBUTING.md#try-the-package-in-another-project)。

## 公共 API 边界

先使用 `@agent-inside/core` 处理智能体、工具、权限、HTTP 请求解析和错误。用 `/client` 处理浏览器请求，用 `/provider` 连接模型，用 `/testing` 检查应用存储。

| 任务 | 导入来源 |
| --- | --- |
| 绑定工具映射或派生预览 | `/tools` |
| 返回带类型的应用数据 | [`/structured`](structured.md) |
| 存储对话记录或验证检查点 | [`/context`, `/context/schema`](context.md) |
| 用 `scopeGrant` 检查已验证的权限快照 | `@agent-inside/core` |
| 连接特定模型 SDK | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## 1.0 之前的兼容性

[上下文指南](context.md) 列出处理对话记录、响应和存储的公开辅助函数。`/context/schema` 中的 `screenStep` 和 `memorySchemas` 为实验性功能。包不导出内部文件。`turn.trace` 的详细路由决策和月度账本布局仍处于实验阶段。生命周期通知请使用 `onEvent`。版本化线程格式有单独的 [存储约定](execution.md)。

[API 报告](../../test/api/)列出了每个入口点的状态。

## 选择软件包

从`@agent-inside/core`开始。将所有扩展程序安装到与Core相同的版本。

| 整合 | 添加到Core | 其他依赖项 |
| --- | --- | --- |
| 通过 HTTP 使用 MCP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| 个人访问令牌或 OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` 用于 Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |

对于直接的 Chat Completions 连接来说，只需要 Core 就足够了。请检查你使用的导入文件，以确保没有遗漏任何必要的依赖项。

| Core 导入 | 安装在Core旁边 |
| --- | --- |
| 根节点：`/client`、`/provider`、`/testing`、`/context`、`/structured` | 无 |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191`和`zod@^4.5.4` |
| `/openrouter` | AI SDK 6，Zod 4，[OpenRouter 对等依赖](providers/openrouter.md) |

根入口 API 的工具模式使用 Standard Schema 和 Standard JSON Schema。工具需要 Zod 时，请安装 Zod 4。
