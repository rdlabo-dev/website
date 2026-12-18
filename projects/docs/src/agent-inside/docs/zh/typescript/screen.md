---
title: "使用自定义请求并提出界面操作建议"
sourceRevision: dc60ec9b1a3bf50e259d042d0abb5cfda9cc19a1841a1d75e9c82477c47a250c
---

顾客说“在表单中填上四人”时，应留在预订页面，用餐人数字段自动填入 4。顾客仍可修改人数或直接退出而不保存。

当应用程序需要验证相关字段的有效性时，可以使用这条路径。Core提供了某种控件或字段的设定。应用程序负责页面的显示、可见性、权限设置、本地化配置、确认流程以及提交操作。对于简单的对话和结构化文本回复来说，不需要进行任何屏幕配置。

对于没有处理程序的提案，可以使用 `tool({ kind: ToolKind.Proposal, description, inputSchema })`。这样的提案形式并不会赋予任何写入权限。而对于 [已确认的行动/行为](confirmation.md) 来说，每当其 ID 发生变化时，都需要再次显示中断摘要、相关更改以及警告信息。请务必将审批按钮与模型生成的控件分开设置。

从 [库存界面](../../examples/typescript/screen.mjs) 开始，以重新使用具有权限的 MCP 读取功能。使用 [共享支票的例子](tools.md#define-tools-that-share-a-scope) 与 `assistant.handle(request)` 结合使用。`prepare` 回调函数在输入验证和速率限制完成后执行。将结果从可信的设置中获取，切勿将请求分散到多个地方。

如果中间件已经加载了当前商店的信息，那么可以将该信息作为 `{ context }` 传递给 `run(input, { context })`、`handle(request, { context })` 或服务器端 `plan(input, { context })`。处理程序会调用 `prepare(input, context)` 或 `prepare(input, question, context)`，并附带相关的日志信息。如果省略了最后一个参数，则参数为 `null`。请求体中的某个字段无法提供该参数。

请将本次轮次的授权上下文返回，以便与`enabled`、保护机制以及查询功能共享应用程序现有的检查内容。例如，仅员工可以访问的界面就可以使用这种回调方式。

```ts
prepare({ message }, context) {
  if (!context || !canViewStock(context)) return new Response(null, { status: 403 });
  return { message, context };
}
```

你仍然可以在 `prepare` 中加载服务。不过，应该只在 `facts` 中返回公开的路由信息。切勿将私有上下文复制到模型可见的字段中。

对于不需要任何模型调用的回答，请从`@agent-inside/core`中导入`immediateReply`，然后从`prepare`中返回`immediateReply(data)`。请提供客户所期望的公共回复字段。当客户端接受进度流时，处理程序会发送JSON，并将`meta.threadId`设置为`null`，同时token 数量为0。对于4xx和5xx错误，则使用原始的`Response`来处理。

- `prepare` 为工具返回了一个私有对象 `context`。如果返回 `context: null`，那么所有已注册的工具映射都会被禁用。为了在不选择任何记录的情况下也能提供只读的渲染功能，可以分别从 `presentation(input, context)` 中获取一个只读的工具映射。这些工具在共享的防护机制之外运行，因此不会自动获得私有上下文。在它们的闭包中，只能使用授权过的数据。通过 `await progress?.('inventory')` 在 `execute(args, { context, progress })` 中，可以报告出符合显示要求的进度信息。
- `facts` 包含了公共的路由提示信息。对于选定的记录，即使在第一次迭代时也是如此，也可以使用 `selection: { kind: "invoice" }`。运行时不会根据字段名称来推断选择结果。
- 对于支持日历功能的请求，请设置 `timeZone`。在 `prepare` 中，可信的 `calendar.today` 或 `calendar.timeZone` 会覆盖此轮次的默认设置。工具和模型输入都使用相同的日期基准。请将 `today` 和 `timeZone` 排除在数据的范围之外，以使用这些默认设置。
- 将每次查询都需要的公开证据放在 `sharedData` 中。分类器仍只会收到路由所需的信息。未设置 `data` 的查询会继承当前轮次的全部输入。设置 `lookup.data` 可将查询输入限定为指定字段和共享证据。若只需要共享证据，请使用 `data: {}`。显式字段优先于共享默认值。
- 直接读取的继承结果为 `readInstructions`，需要回到轮次的 `instructions`。使用 `instructions: { append: 'Preserve quantities in their original units.' }` 来添加一条规则。字符串将替代该读取操作中的域指令。
- 对于 [标记后的文本记录](context.md)，需要设置 `transcript: format`，如果事件可以安全共享的话，那么就可以使用 `prepare(input, question) { return { context: authorizedServices, data: { events: question.events } } }`。Core 则负责存储消息和相关的历史记录。
- 在手动提供 `history` 时，请在授权对话的末尾包含最新的用户消息。只有角色和内容才会被传递给分类器和模型。工具处理程序会收到经过验证的输入以及主机上下文信息。可以使用 `isolated: true` 来排除与记忆相关的信息，从而让对话更加简洁。在提交提案时，需要再次授权相关操作。
- 为具有`canRead`标志的商店添加`policies: { stock: { enabled: ctx => ctx.canRead, progress: 'inventory' } }`。未知的策略键会导致注册失败。请重新处理在`onToolError`中出现的权限失败问题。
- 默认情况下，Jev 可以直接选择界面读取操作。若要限制查询，请使用 `policies: { stock: { lookup: { key: 'inventory' } } }`。可用的主工具提供说明并启用查询。相关工具可以声明 `topic: 'inventory'`。主工具停用时，仅用于查询的配套工具也应停用。带有 `routing: 'reference'` 的参考资料不参与回退，即使因分类不完整而重试也一样。为独立的主工具指定不同的键。若有多个活动组，Jev 会通过一个问题选择一个键或 `other`。各组保留自己的数据、指令和配套工具。
- 对于带有标签的转录文本，只有当所有带有标签的UI事件都可以安全地发送给所有模型时，才需要启用`shareEvents: true`功能。此时，只有事件文本和转换索引会被包含进来。默认情况下，自定义读取器的元数据仍然保持私密状态。
- 将集合`instructions`以及可选的、更短的集合`readInstructions`一次性应用到代理上。被选中的记录会继承所有的指令，再加上`selection.instructions`。每轮游戏中的覆盖操作具有优先权。
- 默认情况下，确认回复的格式与其他回复相同。
- 从`prepare`中返回一个本地化的`acknowledgement`，以回应无需生成的感谢信息。在后续调用中，运行时会保留`thanks`这个约束条件，并给出相同的响应。
- 余额已知时，在助手上提供 `budget: { limitTokens, usedTokens }` 或从 `prepare` 返回该值。需要原子预留时，使用 `budget: { store, scope, period, limitTokens }`。这些值由服务器提供。餐厅应用在整轮对话中只预留一次额度。
- 若需要在不进行推理的情况下检查路由设置，可以在服务器测试中调用`assistant.plan(validatedInput)`。该命令会执行应用程序的回调逻辑，包括所有与数据库相关的操作。同时，该命令会跳过HTTP阶段的验证和速率限制处理。请确保该计划是私有的。

## 一次性注册目录

选择宿主可以与 MCP 共享的查询。一次性注册权限，应用共用的输入检查规则，然后将相同查询的结果格式化以供界面显示。将 `previousCount` 等仅供界面使用的工具保留在界面的映射中。

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, formatReply, formatToolError } from '@agent-inside/core';
import { guardReads } from '@agent-inside/core/tools';
import { screenReply } from '@agent-inside/core/structured';
import { createMcpServer } from '@agent-inside/mcp';

const shared = guardReads(shopGuard, createToolCatalog({
  inventory: { tool: inventory, permissions: ['inventory.read'] },
}));
const agent = createAgent({
  model: provider,
  tools: {
    inventory: formatReply(shared.inventory, value =>
      screenReply(typeof value === 'string' ? value : value.sku + ' has ' + value.count + ' bottles left.')),
    previousCount,
  },
  request: {
    schema, prepare,
    policies: { previousCount: { enabled: ctx => !!ctx.previous } },
    onToolError: formatToolError<Services, Reply>({ inventory: ledgerError }),
  },
});
const mcp = createMcpServer({ name: 'shop', version: '1', tools: shared, auth });
```

如果查询返回 `{ sku: 'red', count: 12 }`，则 MCP 会收到这两个字段。聊天中显示“red 还剩 12 瓶”。格式化过程无需再次调用模型。即使聊天格式化程序忽略私有字段，也不要在查询结果中包含这些字段。

对于经过认证的 MCP，请使用受权限控制的工具，并将当前的授权信息包含在聊天请求的 `prepare` 结果中。使用 `guardReads` 来进行共享输入的检查。而 `enabled` 则仅适用于聊天相关的操作。渲染器、进度跟踪、路由处理以及 `onToolError` 都只适用于聊天场景。MCP 适配器在收到原始的数据后，会对其进行处理。请确保这些数据可以被安全地共享。

请将工具名称的映射信息传递给`formatToolError`。每个值要么是接收`(error, context)`的回复函数，要么是包含`{ when, report, message }`的策略。对于没有处理程序的工具来说，会出现失败情况。只有同步的`when(error)`返回true时，才允许使用回退方案。Core会调用可选的`report(error, context)`，并且即使报告失败，也会对`message(context)`进行格式化处理。允许授权失败的情况继续发生。避免将异常详细信息发送给模型。

对于卡片和按钮，需要将它们返回到 [带类型的数据](structured.md) 中，然后在应用程序中对其进行渲染。在将它们发送给客户端之前，请先选择公共字段，并在服务器上授权相关链接。

## 共享查询而不共享聊天回复

用 `formatReply` 包装可移植的读取操作可生成确定性文本，用 `draftReply` 包装则可生成经过审核的模型草稿。使用来自 `@agent-inside/core/tools` 的 `guardReads` 在所有路径上验证共享字段。守卫接收经过身份验证的上下文，操作只接收自己的参数。将生成的目录传给 MCP。使用来自 `@agent-inside/core` 的 `formatReply` 在聊天中呈现结果。

```ts
const shared = guardReads({
  fields: { shop: z.string() },
  check: ({ shop }, context: Shop) => shop === context.name ? undefined : 'Select this shop first.',
}, { stock });

const chat = {
  stock: formatReply(shared.stock, result =>
    screenReply(typeof result === 'string' ? result : String(result.quantity))),
};
```

警卫的说明会直接显示在聊天回复中。允许的结果则会通过格式化工具进行处理。对于字段为空且不需要执行任何操作的消息，可以使用`screenReply`从`@agent-inside/core/structured`中获取相关信息。如果需要继承消息长度限制，则可以使用`stepSchema`和`screenStep`组合使用。在`createToolCatalog`中声明权限，并授权对每次请求的访问权限。聊天路由默认采用直接方式，但也可以通过`reference`或`model`进行自定义。`enabled`则用于控制聊天中的发现过程。默认情况下，返回`context: null`以排除某些操作，同时取消对检查点内存的访问。提供的对话内容仍然可见，但在提交之前，需要按照授权范围对其进行过滤处理。

## 自定义请求

`@agent-inside/core/context/schema` 入口提供用于观察记录索引的 `readTurn`，以及用于表示有范围限制、从 1 开始计数的位置的 `choiceSelections(fields, { groups, items })`。使用 `resolveChoices` 根据原来已授权的选项解析这些值。使用来自 `@agent-inside/core/tools` 的 `nextCalendarDay` 按自然日递增。营业日由应用决定。

在根条目中，使用`createAgent({ model, tools })`来保存文本以及被管理的线程信息。对于拥有自己授权记录的应用程序，将`request: { schema, prepare, transcript }`传递给`createAgent`。Core默认使用`screenReply`。当你的响应需要额外的字段时，需要提供`reply`。这种模式采用结构化的提供者机制，它接受类型化的请求对象，而授权和记录则由主机负责处理。在这种模式下，不需要提供`auth`、服务器线程存储或持久化执行相关的信息。

```ts
const turn = await agent.run({ message: 'How much stock is left?' });
if (turn instanceof Response) return turn;
if (turn.finishReason === 'completed') console.log(turn.output);
return turn.toResponse();
```

在推理之前，可以执行验证、确认或主机端的响应操作。对于JSON或SSE的传递，可以使用`agent.handle(request)`。这两种方式都使用相同的输入参数，并且采用相同的授权工具、预算以及经过审核的回复方式。如果没有需要控制的参数，那么就不需要进行用户界面配置。

## 可选控件

`reply`的第二个参数包含了经过验证的提案以及需要明确说明的内容。如果您的应用程序需要显示这些内容，那么请保留这些字段。此外，回调函数还会对读取到的纯文本进行格式化处理，其中第二个参数则不会被包含在内。

```ts
reply: (message, details) => ({ message, fields: [], action: null, ...details }),
```


应提供具有唯一非负整数ID的可见控件，这些ID的格式为`kind`(`input`, `open`, `press`或`manual`)，同时还需要带有模型安全标签的控件。此外，还应包含用于回答、澄清以及阻止操作的工具，同时根据情况还需要提供`choose_control`和`fill_form`这些控件。该模型可以提出单一操作，也可以对不同的输入进行编辑。用户界面可以确认这些提议，并确保在提交时进行授权检查。`screenStep()`这个模式来自`@agent-inside/core/context/schema`，它描述了回复的格式。

`configure`可能会提前返回HTTP的响应。只需将服务器选定的选项以及授权的工具传递给计划中。该处理程序接受与`assistant.handle`相同的`stream`、`defer`和`errorStatus`交付方式。

## 餐厅应用中的结构化回复

使用 [有结构的例子](../../examples/typescript/structured.ts) 与 Zod 4，并采用直接传输方式。这种结构化的输入方式不会加载任何 AI SDK，也不需要任何 Workers 类型的绑定。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';

const lookup = tool({
  kind: ToolKind.Read,
  description: 'Look up stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }) => ({ sku, count: await readStock(sku) }),
});

const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: { lookup },
  instructions: 'Check inventory using the requested SKU and report the exact count.',
});
const { reply, usage } = await assistant.run('How many bottles of R12 are left?');
```

这些读取操作为结构化回复提供了证据。当用户界面需要确定性表示时，可以在主机上保留特定于应用程序的格式。

这家餐厅的应用程序为员工的工作流程提供了相应的政策设置。

- **直接读取。** 选择 `directReads: { tools: authorizedReads }` 以实现无副作用的查询操作。在运行时，系统会从名称与描述中生成单个 `read` 查询，并将其与难度等级一起进行批量处理。如果某个选择被确认可行（默认值为 0.8），那么该选择会优先于其他显式的路由方式被采用。如果审查结果认为该选择不可行，那么下一个模型只能在读取列表中进行重新选择。而那些不确定的选择则会被交给显式的路由方式以及默认的工具来处理。使用此选项时，可以将 `other` 保留用于备用方案，同时可以省略顶层的 `required`。
- **选择。** `classification.questions` 随难度检查一并发送。可按问题设置 `classification.minimumConfidence`（例如 `{ read: 0.8 }`），从而在该项判定中忽略置信度缺失或过低的情况。首个匹配 `when` 全部条目的路由提供其工具及可选的必用工具，并可覆盖指令、重试指令和数据。判定缺失或未知时使用默认工具。每组只提供已授权工具。自定义查询仍可使用现有的 `prepare` API。
- **对话。** 来自 `/context` 的 `renderDialogue` 会将打包的对话轮次映射为消息，并保留原始索引以便引用证据。请提供包括当前问题在内的完整对话；只有一个问题时可省略。Jev 通过 `state.dialogue` 接收此前最多六条投影后的消息。可用 `classification.context.dialogue` 覆盖这一投影方式。
- **进度。** `onProgress`负责解释和起草工作。那些被标记为`presentation: true`的回复和工具，表示它们处于回答阶段。只有处于活动状态的分支才会产生进展。
- **预算。** 可选的 `budget.reserve(estimatedTokens)` 在调用任何模型之前运行。估算采用初始路由中的最大值及 `budget.maxOutputTokens`。返回 `{ reply }` 表示拒绝，返回 `{ settle }` 表示允许。成功、取消或出错时，运行时只调用一次 `settle(usage)`。账户、配额、存储及拒绝响应均由宿主决定。

[客户端](context.md#encrypted-history-with-cursor-pagination)能够独立于滚动操作来解密授权消息。在补录过程中，它可以在每个问题下加载最多两页内容。如果某个前缀缺失，那么新的检查点就会被阻塞，直到该前缀被恢复为止。餐厅应用程序使用安全的文本格式进行数据存储，同时将订单信息单独保存，当选择某个事件时，还会跳过对一般内存的访问。检查点信息被存储在下一个加密的回复中。服务器则负责存储不透明的信封结构。

## 使用自定义 HTTP 传输

若使用 XHR 或其他自行处理身份验证的传输方式，请将应用有效载荷的模式传给来自 `@agent-inside/core/client` 的 `createReplyDecoder({ replySchema, onProgress })`。使用 `isEventStream(contentType)` 选择解码路径，使用 `AgentClientError.fromResponse(status, body)` 处理 HTTP 失败。对于 JSON，使用 `await decoder.finish(jsonText)`。对于 SSE，收到进度时调用 `decoder.cumulative(textSoFar)`，读到流末尾时调用 `await decoder.finish()`。客户端等待 Standard Schema 验证完成，包括异步转换。客户端模式无需 JSON Schema 转换器。从 `data` 读取已验证结果，从 `meta` 读取分别验证过的用量、预算和检查点。事务型配额存储可从 `@agent-inside/core/structured` 导入 `mergeOutcomes` 和 `Outcomes` 类型。


## 根据所选记录回答

该应用程序在做出第一个模型决策之前，可能需要先执行读取操作。在 `prepare(input)` 内部，需要授权用户，然后返回包含私有服务上下文的选择结果。

```ts
return {
  message: input.message,
  context: { invoices },
  selection: {
    kind: 'invoice',
    async load({ invoices }) {
      const row = await invoices.findVisible(input.id);
      return row && { invoice: { dueDate: row.dueDate, total: row.total } };
    },
  },
};
```

每个计划中，Core 只加载一次记录。缺少上下文或结果为 undefined 时，请求会以 HTTP 403 结束。默认情况下，加载选定记录后会保留获授权的对话并舍弃范围更广的记忆。分类器通过 `selectedRecord` 获得公开类型。模型输入包含 `load` 返回的字段。切勿返回原始数据库行，也不要根据选择类型作出授权决定。

对于可选的内容，请将公共提示放在主工具策略的`lookup.facts`中。Core会将这些提示与仅适用于符合条件的工具的请求信息合并在一起。重复的关键值会被排除在外。

### 迁移进度和直接查询

将 `routing: 'direct'` 从普通屏幕显示中移除。当该功能被启用且获得授权后，它仍然会参与直接选择过程。可以将 `reference` 或 `model` 保留下来，以限制选择范围。

从回复计划中移除 `answerTools`。内置回复、展示工具和证据草稿会自动报告回答进度。仅有自定义名称不再表示正在回答。如需自定义状态文本，请使用工具的进度回调。把证据读取标为展示工具会改变可供查询的工具集合，因此只应为渲染器设置此标记。
