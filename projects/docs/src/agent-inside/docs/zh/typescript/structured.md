---
title: "开始结构化对话"
sourceRevision: feeddd15425e84639d1f58b162eafcab48db6fbb6afa09ae1bbe48330aa14092
---

使用 `createAgent({ model, replies: {}, tools })` 时，由宿主控制访问权限。更改 `context` 会限制当前可用的工具，但不会删除先前的观察结果。权限变化时，请新建 `agent.thread({ scope: [tenant, user, accessVersion] })`。切勿在这些作用域之间共享固定内存。注入时，请在自己的工厂函数上使用 `typeof agent` 或 `ReturnType<typeof buildAgent>`。`AgentOptions` 和 `AgentOf` 描述普通对话。

要获取带类型的可预订时段列表，请[将 `output` 传给 `run`](invocation.md#get-a-typed-result)。如果应用还需要控制智能体如何追问缺失信息、分派查询或结束本轮对话，请为直连模型配置 `replies`。将这些选项放在 `replies` 内部，而 `model`、`models`、`instructions` 和 `tools` 保持在顶层。每次调用（包括会话线程中的每一轮）都应通过 `{ context }` 传入私有服务。

创建计划前先在宿主中授权工具。结构化计划与自定义请求模式不接受智能体级别的 `auth` 设置。自定义请求中，应通过 `prepare` 返回当前权限，供受权限控制的查询使用。

使用 `agent.thread({ scope })` 可以开始一个具有特定范围的对话，而使用 `agent.thread({ scope, id })` 则可以恢复之前的对话。范围信息可以在服务器上获取。请将 `startThread()` 和 `resumeThread(id)` 保留下来，因为这些地址已经被主机隔离了。这些快捷方式不会接受额外的参数。

返回的句柄是 `StructuredThread`。其 `run()` 返回 `StructuredTurn`，其中包含带类型的 `reply` 和用于显示的 `text`。`runStreamed()` 会发出 `StructuredTurnEvent` 值。请用 `StructuredThreadError` 处理被拒绝的运行。`run()`、线程结果和计量错误中的 `usage` 与 `agent.run()` 使用相同的 `Usage` 类型。请从 `@agent-inside/core` 导入该类型。总数不完整时为 `null`。输入和输出分别计数，详细调用和条目保留在服务器端。

对于那些有固定解释的请求，只需传递 `constraints: { waitlist: { description: 'Live waitlist position', reply: { message: 'Please contact the host.' } } }`。Jev 会作为答案出现，同时也会与难度问题一起被呈现。如果能够以至少 0.9 的置信度确定某个选项是正确的，那么就可以完成该请求。而那些不确定的选项则会继续被生成。请确保在工具中保留授权和数据验证的功能。

使用有名称的地图来标识用于处理已审核文本的工具。只包含那些被允许用于此请求的操作。该结构化计划排除了那些需要许可目录或父代理才能使用的工具。所读取的数据可以作为模型可见的证据。提案或操作完成后，会生成公共收据。在执行操作之前，系统会先检查审批情况，同时不会将原始操作结果包含在响应和对话历史记录中。

根据客户所拥有的历史数据，`conversationContext({ history, context, source, isolated })`将最近的对话与摘要记录区分开来。当调用者选择更窄的範圍时，可以将`isolated`设置为排除该摘要记录。不过，主机仍然需要授权所有提交給模型的消息和观察数据。

在使用有组织的提供方时，可以省略 `tools`，从而获得经过审核的回答、对问题的进一步说明，以及对于被拒绝的请求的详细解释。运行时会负责对请求进行分类处理，选择相应的模型，验证回复内容，然后让 Jev 在返回回复之前对其进行审核。

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, instructions, replies: {} });
return assistant.handle(request);
```

### 回复语言与选项

在管理对话时，系统会提供内置的文本和屏幕回复功能，同时还会生成草稿。这些功能要求模型使用指定的语言，或者默认使用用户的语言。请确保在说明中保留与产品相关的语言规则。你的应用程序会提供本地化的固定文本，包括直接展示给用户的工具结果，同时还会通过代码来翻译出现的错误。

为了进行确认，该模型使用明确的意图来调用`ask_user`，并将选项以与问题相同的语言进行呈现。例如，应用程序接收到这样的回复时，并不会记录任何法语词汇。

```json
{
  "message": "Continuer ? Oui ou Non ?",
  "clarification": "yes_no",
  "replyOptions": ["Oui", "Non"]
}
```

按给定顺序呈现 `replyOptions`。Core 会比较 Unicode 规范化形式，检查消息中是否有二至四个不同的标签。选项缺失、重复或无效时，问题仍允许自由输入。只有显式指定 `yes_no` 且有两个有效标签时才保留该提示。其他问题均返回 `none`，模型省略提示时也一样。提示表示模型声明的意图。模型可以为任何二选一问题指定这种提示，因此始终显示实际提供的标签，不要固定显示“是/否”。提示只描述呈现方式，不能批准操作。

### 连接查询与自定义回复

传入非空的可移植工具映射，保留全部三种内置回复。如需不依赖 SDK 的库存查询，请在此入口声明读取操作。运行时会将查询结果转换为经审核的消息，绝不会直接将原始结果序列化为 HTTP 回复。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const stock = tool({
  kind: ToolKind.Read, description: 'Read stock',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }) => inventory.count(sku),
});

const assistant = createAgent({ model: provider, models, tools: { stock }, replies: { memory: conversation } });
return assistant.handle(request);
```

可选的对话存储系统具有与托管助手相同的`load`和`save`接口。运行时会保留最近的六条消息，压缩较旧的记录，并将这些记录存储为私有数据。在估算结构化预约时，系统会加载这些历史记录，同时跳过那些被拒绝的预约记录。对于每个被授权的对话，应使用单独的存储系统来保存相关数据。如果客户拥有加密后的对话记录，那么只需提供预期的对话内容以及相关的记忆信息即可。

要自定义内置的回复选项，需要提供一个具体的回复工具列表。这个列表应该是空的，也就是不包括任何具体的回复选项。

```ts
import { createAgent } from '@agent-inside/core';
import { replyTools, ReplyTool } from '@agent-inside/core/structured';

const replies = replyTools({
  descriptions: { [ReplyTool.Answer]: 'Answer using verified inventory data.' },
});
const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: replies.tools,
});
```

对于需要先获取缺失信息后才能进行查询的路线，应使用 `replies.ask`。而在 `replyTools` 中，可以使用 `format` 来将经过验证的 `TextReply` 映射到应用程序的回复格式中。导出的 `ReplyTool` 值和类型涵盖了 `Answer` (`answer_question`)、`Ask` (`ask_user`) 以及 `Blocker` (`explain_blocker`)。至于自定义工具的名称，则仍然可以自行定义。
