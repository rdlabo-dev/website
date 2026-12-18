---
title: "Agent API"
sourceRevision: c6eacd96d1993a28faf814b1bd86f1a0e89b4380966a3e76c6f849caed935f97
---

请先运行[首次对话示例](README.md#ask-about-a-table)。本页介绍如何注册工具、运行一轮对话并读取结果。

## 一次注册

从 `@agent-inside/core` 导入 `createAgent`，用于直接连接，其中包括 [Chat Completions](providers/chat-completions.md)、自定义传输方式以及 Workers AI。此外，根对象还会导出 `AgentOptions`、`AuthenticatedAgentOptions` 和 `Provider` 这些类型。对于单个 [AI SDK 模型](providers/README.md#ai-sdk) 来说，可以保留根工厂，并将 `model: aiSdk(languageModel)` 作为参数传递。而对于托管工具或分层路由的情况，则需要传递 `model: aiSdk(provider, models)`。预设中包含了默认的层级结构。

对于没有使用`request`或`replies`的对话情况，可以使用`@agent-inside/core`中的`type InventoryAgent = AgentOf<typeof options>`来进行依赖注入。使用`satisfies`来检查配置值，而无需扩展工具名称或执行标志。对于自定义请求和受控回复，可以使用`typeof agent`或`ReturnType<typeof buildAgent>`来直接推断出类型。如果需要使用自定义的回复格式器，则将其结果类型提供给`createAgent<Reply>`。

`AgentInput`可以接受文本或[已排序的内容部分](client-input.md)。每次调用都会启动一个运行过程。一个线程会绑定到一个所有者，并负责处理相应的对话内容。`RunResult`则负责报告该运行过程的结果。

一次运行指一次调用，包括单次调用或委派操作。一轮对话指在历史记录中一起保存的问题和回答。`StreamedRun` 提供 `RunEvent` 值。读取最后的 `event.result` 或等待 `stream.result`。服务端的 `AgentEvent` 观察者仅收到状态和计量信息。界面处理程序会收到单独的 `RequestContext`，其中的权限和服务仅适用于当前的 HTTP 请求。

在工具使用这些服务的位置，需要声明这些服务。例如，可以将其处理程序标注为`execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`。代理会从注册表中获取所需的上下文信息以及工具的名称。可以在执行时传递这些服务，或者通过授权机制来提供它们。请参阅[已输入的审批示例](invocation.mts)中的说明。

这两种方法都接受经过验证的[Fetch Request](http.md)作为第一个参数。对于[输入屏幕请求](screen.md)，需要为`createAgent`提供`request: { schema, prepare }`。这个过程包括验证、准备以及结果的交付。普通的文本处理工具可以直接返回`turn.toResponse()`。而完成的[结构化的结果](invocation.md#get-a-typed-result)则需要使用序列化器来处理。

### 模型审核

保留默认配置即可进行完整审核。若以读取为主，可在创建直连、AI SDK 或结构化智能体时设置 `review`，以减少模型调用次数。

```ts
const agent = createAgent({ model, tools, review: 'writes' });
```

| 模式 | 评论者所检查的内容 |
| --- | --- |
| `all`（默认设置） | 查找、操作、回复以及对话摘要 |
| `writes` | 除了已知的查询或内置回复之外的其他操作，以及对话的摘要。 |
| `off` | 没什么，包括对话的摘要。 |

如果跳过审核流程，那么不准确的回复仍有可能被发送给用户。仅仅有完成的回复并不能证明预订已经成功。因此，需要借助应用程序的执行记录来进行验证。无论采用哪种模式，分类、限制、授权、需要人工审批、模式验证以及预算限制等规则仍然适用。

## 创建智能体

从 `createAgent({ model, tools })` 开始，进行 [直接连接](providers/README.md) 操作。将每个操作名称映射为 [工具](conversations.md#actions-and-existing-tools)。添加 `storage` 以保存对话记录。只需创建一次代理程序，然后在每次运行时都将其与当前调用者绑定在一起。

| 方法 | 返回值 | 适用场景 |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | 开始聊天，或者提供已保存的身份信息。 |
| `agent.runStreamed(message, options?)` | `StreamedRun` | 实时跟踪进度，并等待最终结果。 |
| `agent.startThread({ scope }?)` | `Thread` | 请保留这个新的`id`。 |
| `agent.resumeThread(id, { scope }?)` | `Thread` | 在下次运行时，绑定已保存的ID，并检查其所有权情况。 |
| `thread.run(message, options?)` | `Promise<RunResult>` | 继续处理该把手的拥有者以及相关的身份信息。 |
| `thread.runStreamed(message, options?)` | `StreamedRun` | 继续推进各项进展活动。 |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | 启用了中断功能。[批准或拒绝该存储的操作](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | 已启用检查点。[恢复已保存的执行结果](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | 已启用检查点功能。丢弃一个有效的读取检查点。 |

在配置 `storage.conversations` 或使用 [手动工具目录](tools.md#share-a-catalog-across-requests) 时，在启动或恢复线程时，或者在每次直接调用代理时，都需要提供由服务器生成的 `scope`。经过身份验证的代理则会从 `principal` 中获取所属者信息。线程 ID 用于确定对话的归属对象，而范围则决定了谁可以使用该对象。

一个负责转发宽泛的 `AgentOptions` 的工厂可能会启用检查点功能。其调用者必须提供相应的范围信息，并使用文本描述方式来表示配置细节。使用 `satisfies AgentOptions` 可以保留具体配置的确切功能特性。

## 已认证的智能体

当某个工具声明了权限时，需要在配置代理时指定[认证](../../sdk/typescript/auth/README.md)。当`createAuth`接收到权限目录时，代理和MCP都会在注册过程中拒绝未知的权限。不过，每个用户仍然可以获取目录中的部分权限。可以在每次运行代理时指定一个受信任的主体，或者通过`agent.startThread({ principal })`将其绑定到代理上。该策略会指定每次操作时的当前服务、权限范围以及授予的权限。调用者无法覆盖这些设置。

对于依赖注入来说，请使用 `satisfies` 来验证提取出的设置是否正确。请保留所推断出的工具键和服务类型。

```ts
import { createAgent, type AuthenticatedAgentOptions, type AuthenticatedRunOptions } from '@agent-inside/core';
import type { Principal } from '@agent-inside/auth';

const options = { model, tools, auth } satisfies AuthenticatedAgentOptions<typeof tools, Principal>;
const agent = createAgent(options);
const request = { principal, threadId } satisfies AuthenticatedRunOptions<Principal>;
const turn = await agent.run(message, request);
```

另一个独立的 MCP 服务可以使用来自 `@agent-inside/mcp` 的 `AuthenticatedMcpServerOptions<typeof tools>`。该服务的认证过程需要验证 bearer 凭证。仅依靠应用内的会话策略是无法完成这一过程的。

## 运行选项

以下选项描述了一种没有认证策略的代理。对于经过认证的代理来说，需要传递 `principal`，以及可选的 `threadId`、`budget`、`limits`、`output` 和 `signal`。已经拥有身份的连接认证线程本身就已经拥有了自己的身份。使用 `ephemeral: { screen: 'inventory' }` 来存储最多 16 KiB 的 JSON 数据，这些数据可以用于运行、流式处理、恢复或继续操作。只有数据的生成及其审核过程会使用到这些数据。在每次调用时都需要重新提供这些数据。这些数据永远不会直接存储在历史记录、摘要、检查点或事件中。模型可以将这些数据复制到已保存的答案或工具参数中。请将机密信息保存在私密的环境中 `context`。

接受经过验证的简历和恢复方案，包括`ephemeral`、`signal`、`limits`，同时支持检查点功能，即`budget`。请提交原始的预算账户信息。读取新模型所要求的恢复指标。

请发送一个非空的字符串。在运行时，系统会恢复历史记录。TypeScript会根据已注册的工具来推断出工具的名称以及所需的服务上下文。一个线程句柄只能被其所属的范围所使用。在每次运行时，都需要提供相应的权限、服务以及取消操作。如果在调用任何模型或工具之前就将这些参数传递给构造函数，或者给线程句柄分配了预算，那么就会引发错误。

| 选项 | 默认值 | 含义/意思 |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | 新 UUID | 仅作为代理角色使用。请保存当前轮次的ID，以便后续使用。 |
| `scope` | 对于本地、非持久性的聊天来说，这是可选的。 | 该功能对于配置好的对话存储、手动目录以及无需认证即可进行的持久性操作来说是必要的。建议使用可信的标识符，例如`[tenantId, userId]`。 |
| `context` | 没有服务 | 传给工具处理程序的私有对象。如果工具类型要求提供上下文，则必须传入。 |
| `allowedTools` | 所有工具 | 已注册的域名列表。请传递 `[]`，以拒绝所有应用程序工具的使用。无效的显式值 `undefined`。 |
| `budget` | 创业公司的预算，否则则没有账户限制。 | 在启动或每次运行时，提供一定的代币数量。可以使用`{ limitTokens, usedTokens, accountId }`来共享剩余的数量。 |
| `limits` | 启动时配置的上限 | 为本次调用[收紧步数、token 数、重试次数、输出量或超时限制](invocation.md)。 |
| `output` | 文本 | 为 [带类型的结果](invocation.md#get-a-typed-result) 提供带有 JSON Schema 输入转换器的 Standard Schema。 |
| `signal` | 无法取消 | 在请求中传递一个 `AbortSignal`，或者使用 abort 控制器来处理这种情况。 |

[预算](usage.md)还可以指定`maxTurnTokens`，即事务性`store`、[`holdTtlMs`](usage.md#abandoned-reservations)或`monthlyTokens`，而不是`limitTokens`。如果没有账户ID，那么每次运行的权限将遵循所有者范围。而启动权限则适用于整个代理。更改对话ID并不会重置账户。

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
| `errorCode` | 在失败的旋转过程中，出现了机器可识别的代码。[在你的应用程序中将其翻译出来。](http.md#translate-assistant-errors)。 |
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

已完成但尚未结束的会话仍然保持其状态。在写入数据时，可以使用幂等性键，以及[协调那些不确定的结果](confirmation.md#reconcile-an-uncertain-write)。被拒绝的预订可能没有任何余额。如果结算失败，那么虽然可以获取当前的使用情况，但无法确认实际的余额。请与您的存储系统进行同步处理。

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

每个事件都包含了一个尝试ID（`runId`）、一个根执行ID（`rootRunId`）、一个从1开始的序号`sequence`，以及以毫秒为单位的Unix时间戳`timestamp`。可以使用这个序号来对各个尝试进行排序。系统会保留这些数字，因此，某个事件的缺失可能意味着该事件仅发生在服务器上。恢复操作会启动一个新的尝试。可以使用`usage.recorded.entry.runId`来将同一检查点下的多个尝试中的费用进行分组处理。通过`entry.id`来消除重复的数据。即使观察者无法访问或没有人读取该数据，系统仍然会使用内部账本来进行会计处理。

无效的消息以及格式不正确的线程ID会导致在执行之前返回错误。在这种情况下，迭代器只会返回`run.completed`，而服务器观察者则不会收到任何事件。而格式正确的未知ID则会被用于存储查询，并触发相应的生命周期事件。不过，这两种情况都不会触发任何模型的执行。

执行立即开始，可选择是否消费 `events`。有效的运行先发出 `run.started` 和进度事件，最后发出 `run.completed`，其中的 RunResult 与 `result` 相同。即使已完成，也要检查结束原因。若执行被拒绝，迭代器和结果都会报告失败。传入信号即可取消。最终事件含服务器诊断信息，切勿将其完整转发给浏览器。

## 观察单次运行

将 `onEvent(event)` 传递给 `createAgent`，使用 `replies.onEvent` 来定义自定义的回复计划。从同一入口点导入只读的 discriminated union `AgentEvent`。每个被接受的运行都会有一个随机生成的 `runId`。在共享代理上同时进行多个运行是可能的。使用对 `(runId, stepId)` 来关联进度信息与 `turn.trace`。这些ID只是用于诊断目的，并非用于存储凭据。

| 事件 | 含义/意思 |
| --- | --- |
| `run.started` | 该任务已开始执行。HTTP阶段的解析和配置检查则不在该任务的执行范围内。 |
| `route.selected` | 最低难度级别，且适用于特定型号的设备。 |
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
| `createAgent` | 每个模型适配器都应使用根元素`tool`作为构建器。 | `budget: { limitTokens }`，或者[特定提供商的预订](providers/README.md) |
| [`run(request)`和`runStreamed(request)`](http.md) | 请提供 JSON 或 SSE。 | 首先，进行身份验证，并限制请求的大小。 |
| `createAgent({ model, tools, request })` | 由`prepare`指定的便携式工具 | 在验证之后，但在准备之前，会执行`allow`操作。 |
| `createAgent({ model, tools, replies })` | 为文本指定的读取方式，以及用于输入回复的终端工具 | 令牌配额或对`maxOutputTokens`的预留 |

SDK 适配器接受通过根入口的 `tool` 构建器创建的工具。使用结构化端点时，在调用 [`assistant.handle(request)`](http.md#return-an-http-response) 之前验证请求身份和权限。

## 配置 TypeScript

该根节点仅使用 Core 作为直接提供者。需要从 `@agent-inside/core/ai-sdk` 中导入 `aiSdk`，以包裹 SDK 模型。同时，还需要在 Node HTTP 和 Buffer 类型的开发依赖项中包含相应的 `@types/node`。第一个对话的版本为 TypeScript 5.9、`strict` 和 `NodeNext`。

在启用 `exactOptionalPropertyTypes` 的情况下，AI SDK 6.0.220 报告了其声明文件中的通用工具类型错误。如果您的项目允许的话，`skipLibCheck` 会跳过声明检查，但仍然会对应用程序的类型进行检查。直接采用 `/structured` 的方式可以避免 AI SDK 的依赖关系，同时还能确保应用程序的声明符合所有要求。

[源地图](../../sdk/typescript/core/src/README.md) 将公共 API 与路由、执行、上下文以及提供者模块相连。

为了在一个独立的应用程序中尝试本地构建功能，请使用 [整理核心工作区](../../CONTRIBUTING.md#try-the-package-in-another-project)。

## 公共 API 边界

先使用 `@agent-inside/core` 处理智能体、工具、权限、HTTP 请求解析和错误。用 `/client` 处理浏览器请求，用 `/provider` 连接模型，用 `/testing` 检查应用存储。

| 任务 | 从国外进口 |
| --- | --- |
| 绑定工具映射，生成预览或保护数据。 | `/tools` |
| 返回已输入的应用程序数据 | [`/structured`](structured.md) |
| 存储转录结果或验证检查点是否正确。 | [`/context`, `/context/schema`](context.md) |
| 请检查经过验证的权限快照，其编号为`scopeGrant`。 | `@agent-inside/core` |
| 请连接特定的模型 SDK。 | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## 1.0 之前的兼容性

[上下文指南](context.md)中列出了公共的传输记录、回复信息以及存储相关的辅助功能。而`/context`和`/context/schema`中的其他功能则属于实验性功能。内部文件则不在这些功能列表中。`turn.trace`中的详细路由安排方式以及每月的账本布局方式也属于实验性功能。如需获取生命周期相关的通知，请使用`onEvent`。版本化的线程格式则有一个独立的[仓储合同](execution.md)。

[API 报告](../../test/api/)列出了每个入口点的状态。

## 选择软件包

从`@agent-inside/core`开始。将所有扩展程序安装到与Core相同的版本。

| 整合 | 添加到Core | 其他依赖项 |
| --- | --- | --- |
| MCP 超过 HTTP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| 个人代币或OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` 用于 Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |

对于直接的 Chat Completions 连接来说，只需要 Core 就足够了。请检查你使用的导入文件，以确保没有遗漏任何必要的依赖项。

| Core 导入 | 安装在Core旁边 |
| --- | --- |
| 根节点：`/client`、`/provider`、`/testing`、`/context`、`/structured` | 无 |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191`和`zod@^4.5.4` |
| `/openrouter` | AI SDK 6，Zod 4，[OpenRouter 对等依赖](providers/openrouter.md) |

在根目录 API 中的工具模式使用了“标准模式”和“标准 JSON Schema”。当工具需要使用 Zod 时，请安装 Zod 4。
