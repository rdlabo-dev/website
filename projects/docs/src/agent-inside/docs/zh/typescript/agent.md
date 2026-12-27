---
title: "智能体（TypeScript）"
sourceRevision: c63e1af73ad7af83937c9cf552ce41c1e6bbbf1601f358c7b838f384657a6c24
---

Agent Inside 内置 [Agent Harness](../concepts/agent-loop.md)。

Agent Harness 协调模型和工具处理请求。以“今晚有四人桌吗？”为例。

1. 智能体将用户消息和可用工具的定义发送给模型。
2. 模型选择余位查询工具 `tables`，并提出参数 `{ guests: 4 }`。
3. 智能体验证参数并检查拟议调用是否符合请求。它执行 `tables`，将结果 `['19:00', '20:00']` 发回模型。
4. 模型根据结果回答“19:00 和 20:00 有空桌。”

如果模型需要其他工具，智能体会重复此过程。询问模型下一步做什么，再执行它选中的工具，这就是智能体循环。

Agent Inside 负责执行循环。将模型和 [`tables` 工具](README.md#define-a-tool)传给 `createAgent()`。

```ts id=agent-create-agent
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
})
```

<!-- text=agent-async -->
本指南介绍如何配置 `createAgent()`、运行智能体并继续对话。

## 配置智能体

<!-- text=agent-options -->
| 属性 | 用途 | 本例 |
| --- | --- | --- |
| `model` | 提出工具调用并将结果转为答复 | 使用 `openai()` 返回的模型 |
| `tools` | 注册智能体可调用的工具 | 注册 `tables` 查询余位 |
| `limits` | [限制每个问题的步数](#limit-steps-per-question) | 保留默认的 5 步 |
| `reviewer` | 选择对照用户请求审核提案的模型 | 省略，使用同一模型生成和审核提案 |
| `version` | 恢复已保存的操作时检查工具契约是否仍匹配 | 查询时省略，[修改预订](approval.md#request-approval-in-chat)时设置 |
| `logger` | 记录模型和工具调用 | 按需[启用日志](#log-calls-and-token-usage) |

## 运行智能体

用户每次发送消息时调用 `agent.run()`。要继续对话，传入上次结果中的 `threadId`。

假设用户查完四人桌后，又有两位朋友加入。

> 用户 — 今晚有四人桌吗？
>
> 智能体 — 19:00 和 20:00 有空桌。
>
> 用户 — 六个人呢？
>
> 智能体 — 20:00 有六人桌。

用代码表示这段对话如下。

```ts id=agent-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

一个线程代表一段对话。首次调用时 `threadId` 为 `undefined`，SDK 创建线程。第二次调用使用首次答复的 ID。这样模型就能根据上下文把“六个人呢？”理解为询问今晚的余位。

`for` 循环模拟用户发送消息。在聊天应用中，每次收到消息时执行循环体。

用户发送消息时一轮开始，智能体答复时结束。这段对话有一个线程、两个轮次，每轮都执行上述智能体循环。

<!-- text=agent-run-options -->
| 传给 `agent.run()` 的属性 | 值 |
| --- | --- |
| `storage` | 两次调用使用同一对话存储 |
| `threadId` | 首次调用为 `undefined`，之后使用首次答复中的线程 ID |

### 跟踪智能体循环

调用 `agent.stream()` 跟踪问题在智能体循环中的处理过程。事件流会报告进度，还能在模型撰写答复时向用户展示草稿。

```diff id=agent-progress
- const reply = await agent.run(message, {
-   storage,
-   threadId,
- })
+ const streamed = agent.stream(message, { storage, threadId })
+ let draft = ''
+ for await (const event of streamed.stream) {
+   if (event.type === 'progress') {
+     console.log(message, event.stage, event.description ?? '')
+     continue
+   }
+   draft = event.type === 'reset' ? '' : draft + event.text
+   console.log(draft)
+ }
+ const reply = await streamed.result
```

将每个 `text` 片段追加到草稿。如果模型写完开场白后开始调用工具，`reset` 会清空草稿。本轮结束时用最终结果替换草稿，失败时丢弃草稿。

对于“六个人呢？”，一次 `tables` 调用产生以下序列。

| 阶段 | 智能体的操作 |
| --- | --- |
| `generate` | 向模型发送问题和可用工具，询问下一步 |
| `tool` | 流式传输或构建所选工具调用 |
| `review` | 检查拟议操作是否符合用户要求 |
| `read` | 调用 `tables` 查询余位 |
| `generate` | 将结果发送给模型并请求答复 |

在第一个 `generate` 阶段，模型提议调用 `tables` 并传入 `{ guests: 6 }`。在第二个阶段，它将 `['20:00']` 转为答复。

<!-- text=agent-stream-close -->
若在流结束前停止消费事件，请调用 `await streamed.close()`。它会取消本轮并等待清理完成。跳出 `for await` 也会关闭 TypeScript 流迭代器。

### 获取对话

用户重新打开聊天时，调用 `agent.restore()` 获取[聊天历史](../reference/typescript-storage.md#what-restore-returns)。

```ts id=agent-restore
if (threadId) {
  const { history } = await agent.restore(threadId, { storage })
  for (const message of history) {
    const speaker = message.role === 'user' ? 'User' : 'Agent'
    console.log(speaker, message.content)
  }
}
```

`history` 字段按时间顺序包含问题和答复。用 `role` 决定显示哪一方的聊天气泡，用 `content` 填充文本。

`agent.restore()` 方法不调用模型或工具。显示的时间反映提问时的余位情况。

要继续聊天，将相同的存储和线程 ID 传给 `agent.run()`。历史记录会自动加载。

### 让模型选择工具

让同一聊天回答“预订 B42 是几个人？”。定义 `getBooking` 来查询已登录用户自己的预订。本例中用户 U1 预订了两人桌，编号为 B42。

模型从问题中提取预订 ID。应用通过 `context` 将已验证用户的 ID 和权限传给工具。

```ts id=agent-get-booking
import type { ToolContext } from '@agent-inside/core'

type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = { userId: 'U1', permission: 'readonly' }

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

注册 `tables` 和 `getBooking`，然后询问预订人数。

```ts id=agent-booking-agent
const bookingAgent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables, getBooking },
})

const bookingReply = await bookingAgent.run('How many guests are on booking B42?', { context, storage })
if (bookingReply.status === 'completed') {
  console.log(bookingReply.output)
}
```

智能体回答“预订 B42 是两个人。”用同一智能体尝试前面的余位问题，模型会根据问题提出不同的调用。

| 用户问题 | 拟用工具 | 参数 |
| --- | --- | --- |
| 今晚有四人桌吗？ | `tables` | `{ guests: 4 }` |
| 六个人呢？ | `tables` | `{ guests: 6 }` |
| 预订 B42 是几个人？ | `getBooking` | `{ bookingId: 'B42' }` |

应用无需解析每个问题再将其分派给函数。

## 扩展智能体

假设用户在预订界面选择了四人。工具应始终使用四人，还是由模型根据该选择理解问题？

<!-- text=agent-hints -->
| 属性 | 用途 | 预订界面示例 |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | 给工具传入应用确定的值 | 严格按四人查询余位 |
| `instructions` | 指导模型如何决策 | 以选定人数作为变更基准 |
| [`timeZone`](../reference/context.md#local-time) | 向模型提供当地日期、时间和星期 | 按门店所在时区理解“明天” |
| `ephemeral` | 给模型提供本次问题的信息 | 根据已选四人理解“再来两个人呢？” |

### 向模型提供指令

用 `instructions` 指定模型要遵循的规则。例如，告诉它人数不明确时如何处理。

```ts id=agent-instructions
const instructions = [
  'Use the party size selected on the booking screen as the starting point for changes.',
  'If the party size is unclear, ask the user.',
].join('\n')

const answer = await agent.run('What time can you seat us tonight?', {
  storage,
  instructions,
})
if (answer.status === 'completed') {
  console.log(answer.output)
}
```

> 一共几位？

问题未说明人数，模型也没看到界面上的选择，因此会追问。

### 向模型提供应用信息

用户选择四人后询问“如果再来两个人，今晚几点有桌？”。通过 `ephemeral` 传入当前选择，让模型算出人数。

```ts id=agent-ephemeral
const selected = await agent.run('What time can you seat us tonight if two more join us?', {
  storage,
  instructions,
  ephemeral: { guests: 4 },
})
if (selected.status === 'completed') {
  console.log(selected.output)
}
```

> 20:00 有六人桌。

模型在选定的四人基础上加两人，提议调用 `tables` 并传入 `{ guests: 6 }`。预订界面仍显示四人。

若必须严格按界面确认的人数查询，请将该人数放入 `context`，在工具内读取。

SDK 不会将 `context` 直接发给模型。应用确定的值用 `context` 传入，本轮需要模型解读的信息用 `ephemeral` 传入。若下个问题仍需要当前选择，请重新发送。

### 附加图片和 PDF

将照片与餐厅菜单比对，找出菜名。将照片和菜单 PDF 一起放入 `files`，调用 `agent.run()` 时传入。

在应用中验证文件类型和大小。确保模型和审核器均[支持这些格式](../reference/typescript-inputs.md#check-file-support-before-sending)。

<!-- text=agent-attachment-data -->
本例中 `photoBytes` 是包含 JPEG 数据的 `Uint8Array`，`menuPdf` 是包含菜单的 `File`。

```ts id=agent-attachments
const photo = { mediaType: 'image/jpeg', data: photoBytes }
const files = [photo, menuPdf]
const match = await agent.run('Which menu item matches the photo?', {
  storage,
  files,
})
if (match.status === 'completed') {
  console.log(match.output)
}
```

> 图中的菜与菜单上的玛格丽特披萨相符。

线程不保存附件。要再次询问照片内容，请在下个问题中重新附上照片。

### 获取带类型的答复

要将菜名填入选择字段，请在 `output` 中指定模式。随后可直接从结果中读取菜名。修改上次调用，使 `dishName` 在没有匹配时可为 `null`。

```ts id=agent-structured-output
const dish = await agent.run('Which menu item matches the photo? Return null for the name if none match.', {
  storage,
  files,
  output: z.strictObject({ dishName: z.string().nullable() }),
})
if (dish.status === 'completed') {
  console.log(dish.output.dishName ?? 'No match')
}
```

匹配时可能看到 `Margherita`。没有附件的纯文本问题也能使用 `output`。

## 为任务选择模型

以下设置均可选。从本指南开头的余位查询智能体入手。用 `model` 切换提供商，用 `reviewer` 指定其他模型审核提案。

### 切换提供商

保留 `tables` 的注册并更换模型。要使用 Google，请安装 `@ai-sdk/google` 并设置环境变量 `GOOGLE_GENERATIVE_AI_API_KEY`。

```ts id=agent-provider
import { google } from '@ai-sdk/google'

const gemini = google('gemini-2.5-flash')
const alternate = createAgent({ model: gemini, tools: { tables } })
```

### 按难度路由问题

相比根据日程和预算安排晚餐，查询余位需要的规划更少。在 `model` 中配置三个层级，让智能体为每个问题选择模型，这称为路由。请注册[前例中的两个工具](#let-the-model-choose-between-tools)。

```ts id=agent-routing
const routed = createAgent({
  model: {
    routine: openai('gpt-4.1-nano'),
    reasoning: openai('gpt-4.1-mini'),
    advanced: openai('gpt-4.1'),
  },
  tools: { tables, getBooking },
})

await routed.run('When can you seat us tonight if two more join booking B42?', { context, storage })
```

`routine` 模型（本例为 `gpt-4.1-nano`）负责判断每个问题的难度。分类时它只看到当前问题，看不到对话历史、附件和工具定义。

| 层级 | 典型任务 | 示例问题 |
| --- | --- | --- |
| `routine` | 查询单项事实 | 今晚有四人桌吗？ |
| `reasoning` | 比较结果或用首次结果进行二次查询 | 预订 B42 再加两个人，今晚几点有桌？ |
| `advanced` | 按多项约束规划 | 在预算内安排三天的晚餐，兼顾每个人的偏好。 |

假设分类器把第二个问题分配给 `reasoning`。

1. `gpt-4.1-mini` 提议 `getBooking`，智能体查询预订 B42 的人数。
2. 得知 B42 是两人预订后，同一模型提议调用 `tables` 并传入 `{ guests: 4 }`。
3. 模型根据结果回答“19:00 或 20:00 有四人桌。”

如果提案需要修正，智能体可能在同一轮中升级模型。详细规则见[模型选择](../reference/typescript-models.md#how-the-sdk-selects-a-model)。

即使在同一线程中，智能体也会为每个新问题分类。额外的模型调用计入 [token 预算](#set-a-token-budget)。

### 选择审核器

路由切换答题模型时，审核器不变。此处由 `routine` 模型（`gpt-4.1-nano`）审核提案。可设置 `reviewer`（位于 `createAgent()` 上）覆盖此选择。

<!-- text=agent-review -->
如果用户要求四人，模型却提议六人，审核器可以在执行前拒绝调用。用上文的 Google 模型 `gemini` 审核 OpenAI 的提案。

```ts id=agent-reviewer
const reviewed = createAgent({
  model: openai('gpt-4.1'),
  reviewer: gemini,
  tools: { tables },
})
```

[提供商、路由和审核](../reference/typescript-models.md)

## 管理智能体运行

即使只查询一次余位，也可能分别调用模型来选择工具、审核提案和生成答复。先测量一个问题消耗的 token 数。

### 记录调用和 token 用量

在 `agent.run()` 执行完毕或等待流返回结果后读取 `result.usage`。`requests` 统计本轮模型调用次数，包括路由、压缩、审核和重试。例如，查询后进行审核并再次生成，共调用三次模型。执行工具本身不会增加调用次数。

分别检查 `usage.inputTokens`、`usage.outputTokens` 和 `usage.totalTokens`。如果某项计数缺失或无效，本轮对应字段为 `undefined`。部分提供商只报告总数。`restore` 等无需请求模型的调用会返回全零计数。SDK 不会在已保存的线程、HTTP 响应、服务器发送事件或 MCP 响应中包含用量。

<!-- text=agent-logging -->
将 `console` 作为 `logger` 传给 `createAgent()`，记录模型和工具调用。

```ts id=agent-logger
const traced = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  logger: console,
})
await traced.run('Can you seat four tonight?', { storage })
```

<!-- text=agent-log-record -->
假设首次生成使用了 320 个 token，整轮（包括审核和第二次生成）共使用 790 个。请在日志中查找这些值。

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":790}]
```

`tokens` 字段统计一次模型调用的 token 数，`totalTokens` 字段涵盖整轮。

### 限制每个问题的步数

默认情况下，智能体处理每个问题最多可用 5 步。每一步中，模型可以回答或选择一个工具。如果经常需要[读取多页数据](../reference/context.md#pagination)，请在创建智能体时将 `limits.maxSteps` 设为 1 到 255 之间的整数。

```ts id=agent-step-limit
const search = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  limits: { maxSteps: 10 },
})
```

通过 `run()`、`stream()` 或 `handle()` 提问时，每个问题都重新计步。纠正一次会多用一步。审核、执行工具、模型路由、压缩历史和审批决定均不消耗步数。

如果最后一步完成了查询、重复了本轮已有结果的查询，或提出的工具调用被审核器拒绝，模型还有一次不使用工具作答的机会。它可以解释缺少哪些信息，或请用户澄清。即使上限为 1，查询空位、审核和回答也会产生三次模型请求。直接回答或提出变更无需额外生成。

如果智能体还需要下一步，SDK 会抛出 `reason` 为 `max_steps` 的 `AgentError`。所有请求仍受 token 预算限制，包括最终答复。

### 设置 token 预算

要为一个问题分配 4,000 个 token，请在调用时设置 `tokenBudget`，所用方法为 `agent.run()`。

```ts id=agent-token-budget
const limited = await agent.run('Can you seat four tonight?', {
  storage,
  tokenBudget: 4000,
})
```

SDK 在每次调用模型前检查用量。若已用 3,900 个 token，下一次调用消耗 200 个，总数就达到 4,100。若还需要调用，SDK 会停止本轮并引发 `AgentError`，其中 `reason` 为 `limit`，`limitReason` 为 `token_budget`。

### 设置超时时间

若智能体在 15 秒内未答复，停止查询并通知用户。

```ts id=agent-timeout
const timeout = AbortSignal.timeout(15_000)
try {
  const reply = await agent.run('Can you seat four tonight?', { storage, signal: timeout })
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (error !== timeout.reason) {
    throw error
  }
  console.warn('The request timed out.')
}
```

<!-- text=agent-timeout -->
`AbortSignal.timeout()` 以毫秒为单位。如果工具调用外部 API，请将信号 `signal`（由 `execute` 接收）传给 `fetch()`，以便一并停止请求。

### 取消请求

允许用户在等待答复期间取消余位查询。

```ts id=agent-cancel
const controller = new AbortController()
const pending = agent.run('Can you seat four tonight?', {
  storage,
  signal: controller.signal,
})

// 用户取消时
controller.abort()

try {
  const reply = await pending
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error !== controller.signal.reason) {
    throw error
  }
  console.log('Availability check canceled.')
}
```

<!-- text=agent-cancel -->
调用 `controller.abort()` 通过 `signal` 通知智能体。表达式 `await pending` 抛出取消原因。

已开始的写入（如预订变更）仍可能完成。重试前请[核实原操作](approval.md#recover-when-no-response-arrives-after-approval)。

[在浏览器中添加取消按钮](../examples/http.md#add-a-cancel-button)

### 处理停止的轮次

若首次查询失败，模型可能缺少理解“六个人呢？”所需的上下文。修改 `for` 循环（见[运行智能体](#run-the-agent)），先检查本轮停止的原因再发送其他问题。

```ts id=agent-errors
import { AgentError } from '@agent-inside/core'

for (const message of messages) {
  try {
    const reply = await agent.run(message, { storage, threadId })
    threadId = reply.threadId

    if (reply.status === 'completed') {
      console.log(reply.output)
    }
  } catch (error) {
    if (!(error instanceof AgentError)) {
      throw error
    }

    if (error.reason === 'thread_conflict' && threadId) {
      const saved = await agent.restore(threadId, { storage })
      console.log(saved.history)
    } else if (error.reason === 'limit') {
      console.warn(error.limitReason)
    } else {
      throw error
    }
    break
  }
}
```

| `reason`（位于 `AgentError`） | 应用应如何处理 |
| --- | --- |
| `thread_conflict` | 显示最新历史记录。若无法获取，请检查用户权限和线程 ID。 |
| `limit` | 若 `limitReason` 为 `request_size`，缩短输入。对于 `token_budget`，调整预算前先查看用量。 |

两种情况都应避免自动重发相同问题。

## 小结

智能体现在可根据对话历史回答“六个人呢？”。若界面已选四人，“再来两个人呢？”也会触发同样的六人查询。两种情况都无需修改 `tables`。

还可以按难度路由问题并管理运行时间和 token 用量，工具无需改变。

要在服务器重启后继续对话，请参阅[存储](storage.md)。
