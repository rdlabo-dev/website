---
title: "HTTP"
sourceRevision: b87418a339119eadcfddf97152b09b240e4267f97b9578268d5f1eed1e9e52e9
---

允许员工从应用中查询库存。将每个请求绑定到调用者有权访问的餐厅。

## 通过 HTTP 提供现有智能体

在完成身份验证和请求大小检查之后，将 Fetch 请求传递给现有的代理程序。Core 和 AI SDK 这两种代理程序都支持这种操作方式。

```js
// 请发送关于单个问题的进展情况以及最终的回复。
export function POST(request) {
  return agent.runStreamed(request, { threadId: null }).toResponse();
}
```

对于JSON，请使用`return (await agent.run(request, options)).toResponse()`。该方法会自行选择格式，而不考虑`Accept`的值。流会在第一个公共进度事件时被打开。如果之前有拒绝操作，那么流会保持其HTTP状态以及JSON内容。在流打开之后，除非客户端断开连接，否则流会以`reply`或`error`结束。取消响应内容则意味着当前运行的操作将终止。这两种方法都会遵循`request.signal`的规定，同时也会考虑调用者的信号。

在同一线程中的请求会按照排队顺序进行等待，包括在处理第一个POST请求时也是如此。如果取消一个正在排队中的POST请求，那么将会返回HTTP 499，而不会读取其请求体或推进队列的等待顺序。你可以在服务器上设置请求体读取的超时时间，以控制第一个请求可以等待的时间长度。

正在从 `handleAgent` 迁移？请删除与该对象相关的导入和回调功能。将请求作为第一个参数传递，而将服务器自有的设置作为第二个参数传递。如果回调功能更新了会话信息，那么在迁移完成后，仍然保留该更新后的信息。

请发送一个包含 `{ "message": "How many bottles?" }` 内容的 JSON POST 请求。该处理程序还接受由 `createAgentClient` 发送的多个部分附件。在将二进制数据传递给代理之前，请先验证文件的内容和 MIME 类型。额外的主体字段会被拒绝。如果应用程序需要自己的字段，请使用 `@agent-inside/core` 中的 `readAgentRequest(request)`，并在使用之前验证其 `context`。请保持权限、范围、预算以及线程所有权由服务器来控制。

## 共享智能体

在读取会话的线程ID之前，先序列化同一聊天会话中的请求，包括第一个请求。当多个工作线程为同一用户提供服务时，应保持线程存储和用法账本的持久性。

在启动过程中，需要注册相关工具、模型提供程序、指令、压缩设置以及存储适配器。每个服务器或工作节点都应创建一个实例，且这些实例具有相同的配置。在收到请求时，需要先验证用户的身份，并确认其权限，然后再将私有上下文传递给`run`。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// 服务器启动
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock }, storage });

// 要求对每一个经过身份验证的POST请求进行处理。
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Services,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    allowedTools: canReadStock ? ['stock'] : [],
    context,
    budget: { limitTokens, usedTokens },
  });
  if (turn.finishReason === 'completed' || turn.finishReason === 'interrupted') session.threadId = turn.threadId;
  if (turn.errorCode === 'thread_not_found' && session.threadId === threadId) delete session.threadId;
  return turn.toResponse();
}
```

对于没有会话存储的单个问题，只需传递 `threadId: null`，然后跳过会话的更新过程。不过，授权、限制和计费功能仍然适用。而审批和恢复功能则需要会话的参与。

`preview` 和 `execute` 都会收到当前的 `context` 与 `abortSignal`。工具结果中不得包含秘密信息。每次请求都要重新检查权限。用户失去对历史记录的访问权限时，请新建作用域。每个聊天保留一条会话记录。

将上述处理程序包裹在会话锁中。在链接的路由示例中，共享一个会话对象只会发生在同一个进程中。在多个 worker 之间，需要锁定该共享会话，以防止在读取聊天 ID 或保存聊天 ID 时发生冲突，包括第一次请求时也是如此。仅使用线程锁是无法确保新 ID 的分配的。请参阅 [路线示例](../../examples/typescript/server.mjs) 中的相关说明。

流式传输时，首个进度事件就绪后立即返回 `run.toResponse()`。即使请求被取消，也要保持会话锁，直到 `run.result` 执行结束且会话更新完成。HTTP 200 仅表示流已打开。请从本轮最终结果保存线程 ID。浏览器会在最终回复的 `meta.threadId` 中收到它。

已完成的文本回复包括`data.text`、`data.finishReason`、`meta.threadId`、`meta.usage.totalTokens`，此外还有可选的`meta.budget`。JSON对话回复则包含`X-Thread-Id`。而审批提示则包含`data.text`和`meta.interrupt`。请务必保护相关记录和服务上下文的隐私。

## 按用户设置工具权限

对于[共享授权策略](../../sdk/typescript/auth/README.md)，请提供经过验证的`principal`，而不是手动输入的上下文、范围或工具名称。服务器在获取线程锁后会处理权限的分配问题。系统会根据主体、访问版本、权限以及可用的工具来划分存储的历史数据。在撤销并恢复成员资格后，需要使用新的访问版本。锁键在不同版本之间是稳定的。每次运行的预算默认都使用相同的租户和用户。

使用您自己的`AgentAuth`，并采用像`scope: [user.id]`这样的稳定所有者密钥。这也可以作为默认计费账户的标识。只有当需要由其他账户来支付费用时，才需要提供`billingScope`。每次请求时，都从`authorize`中返回当前的`accessVersion`和`credentialVersion`。如果身份被撤销或重新颁发，那么就需要更换凭证的版本，即使权限保持不变的话。

以下示例使用了手动授权方式。


从服务器端进行授权，通过 `allowedTools`。TypeScript 根据工具映射来推断名称。如果必要的话，可以为每个角色定义单独的列表。在等待 I/O 之前，系统会先获取一份快照，然后重新使用已注册的处理器。

| 请求选项 | 可用的操作 |
| ------------------------- | ------------------------------------------------------------------ |
| 省略 | 所有已注册的工具。仅用于供所有人访问的目录中。 |
| `allowedTools: ['stock']` | 仅库存工具 |
| `allowedTools: []` | 没有应用程序工具。不过，该模型仍然可以回答问题或提出疑问。 |

名称未知或显式传入 `undefined` 时，会在推理前抛出异常。切勿将请求中的 JSON 展开到这些选项中。底层服务仍须执行相同的授权检查，包括记录访问权限和写入审批。如果在一轮对话中途撤销权限，服务必须立即执行这一变更。

这是一个按名称进行分区的明确列表，会忽略重复项以及排序顺序。如果遗漏了某些信息，那么这些信息会被单独存储。改变这个集合会使得无法访问更早的消息、观察结果以及总结信息。在权限发生变化后，需要重新开始一次聊天。如果相同的工具能够访问不同的记录，那么需要在`scope`中指定相应的权限版本，并设置一个稳定的`budget.accountId`，以保持相同的计费账户。不过，旧记录仍然遵循你的存储保留政策。

当访问方式发生变化时，需要清除聊天ID，并隐藏之前的聊天记录。如果服务器首先检测到数据不匹配的情况，那么就会返回404错误。此时，需要清除该会话的无效ID，然后让用户通过下一个消息重新开始聊天。切勿自动重复发送已写入的数据。请保持相同的计费账户不变。

## 向查询传入私有上下文

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});
```

将 `context.inventory` 绑定到当前请求中，使得已登录的用户能够访问该资源。只有来自模型中的 `sku` 才具有访问权限。如果用户切换了存储方式，则需要重新获取访问权限，然后开始针对新存储方式的对话处理。仅拥有线程ID是无法获得访问权限的。

库存信息会保留在服务器上。它返回的数据量可能会影响到模型和审核人员，因此只需返回与回答相关的字段即可。

## 存储托管对话

只需配置一次 `storage.conversations`，并且每个聊天频道都保留一个线程ID。关于并发和隔离的问题，请参考 [线程存储](conversations.md#continue-a-thread)。

## 浏览器客户端

在构建完成后，需要运行 [审批示例](../../examples/typescript/approval.mjs)，使用 `node examples/typescript/approval.mjs`。已登录的用户会立即收到预订选择提示，此时没有可用的代币。在选择好预订后，相同的模式客户端会收到确认信息。只有对特定主题的明确批准才能改变参与方的数量。详情请参阅 [生产检查](examples.md#take-the-booking-example-to-production)。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const chat = createAgentClient({ endpoint: '/assistant' });
const reply = await chat.send('How many bottles?');
if (reply.finishReason === 'completed') console.log(reply.data.text);
else console.log(reply.interrupt.summary);
console.log(reply.meta.usage.totalTokens, reply.meta.budget?.remainingTokens);
```

每一个成功的JSON响应以及终端SSE `reply`，都包含一个`AgentResponse<T>`信封。客户端会验证这种数据格式，然后返回`ClientResult<T>`。无论是文本客户端还是模式客户端，都会提供`meta`，以便进行计费和识别线程的身份。在读取业务数据之前，请先检查`finishReason`。

- `completed` 公开 `data`。Standard Schema 可以验证数组、标量或具有自身 `budget` 字段的对象。
- `interrupted` 暴露了 `interrupt`，同时还暴露了值为非空的 `meta.threadId`。请显示相关摘要，然后通过已认证的简历提交接口来提交决策。该路径会跳过业务验证步骤，同时不会修改本地记录。

如果回复格式不正确，将会返回状态为502的`AgentClientError`错误。

```json
{"data":{"budget":15000},"meta":{"threadId":null,"usage":{"totalTokens":42}}}
```

有关多部分输入的详细信息，请参见[发送附件](client-input.md)。

```ts
import { z } from 'zod';

const screen = createAgentClient({
  endpoint: '/screen',
  replySchema: z.object({ message: z.string() }),
});
const result = await screen.send('Stock?');
if (result.finishReason === 'interrupted') {
  console.log(result.interrupt.summary);
} else {
  console.log(result.data.message, result.meta.usage.totalTokens);
}
```

将 `{ onProgress: setProgress }` 传递给 `send`，以显示来自流媒体的当前状态。而完整的 [事件流](api.md#streaming) 则保留在服务器上。

客户端负责处理 JSON、UTF-8 事件流、通过 `signal` 取消请求以及 `AgentClientError` 上的服务器错误码。若时间线已加密，`history.prepare(message, context)` 可以返回 `{ body, transcript }`。客户端只有在收到完整回复后才更新对话记录。若传输层已提供身份验证，请将 `createReplyDecoder` 与现有的 HTTP 客户端配合使用。

## 返回 HTTP 响应

在标准的对话中，`agent.handle(request, { context })`会处理JSON或SSE。请提供与`run`相同的可信范围或主体信息。同时，使用`run`，并且对类型化数据进行明确的输出映射。

对于自定义的回复选项和发送钩子，请使用直接模型以及`replies`。

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, tools, instructions, replies: {} });
return assistant.handle(request, {
  stream: true,
  defer: (work) => ctx.waitUntil(work),
});
```

默认的POST请求体为`{ message }`。当主机已经解析并验证了自定义请求后，将`{ message: validatedText }`传递给`handle`。该请求信号会在整个流程中传递。对于程序级的调用，`ask(question, signal?)`会返回`{ reply, checkpoint, usage }`。回复可以是表示拒绝或失败的响应。

当请求明确指定偏好`text/event-stream`时，`assistant.handle`会选择SSE作为结果。否则，它将返回JSON。明确的`stream`选项会覆盖协商结果。数据流会输出`progress`，随后是`reply`或`error`。每个`progress`事件都包含一个JSON对象，该对象包含字符串`stage`以及可选的字符串`detail`，例如`{"stage":"interpret"}`。如果不存在详细信息，则自定义SSE客户端应继续解码JSON。请先升级服务器。新客户端需要JSON，而旧服务器则拒绝接受纯文本形式的进度信息。如果在收到进度信息之前就拒绝请求，那么客户端将保持其HTTP状态，并且仍然保留JSON内容。

### 转换助手错误

对于`agent.run()`，在显示`turn.text`之前，请先检查`turn.finishReason`。如果检查失败，那么返回的对话状态将保持原样，且所消耗的时间也会包括已经完成的工作。HTTP处理程序会返回相应的错误响应，并跳过会话的保存操作。如果缺少某个评审记录，则表现为`unavailable`。如果某个提案被多次拒绝，那么最终的结果则表现为`exhausted`。

默认错误包含稳定的 `code` 和英文 `message`。在客户端从 `@agent-inside/core` 导入 `AgentErrorCode` 即可进行翻译。例如，HTTP 429 可能表示 `BudgetBusy`（尚有待结算的预留额度）、`BudgetExceeded`（无剩余额度）或 `RateLimited`（请求过于频繁）。应用知道何时重置额度。

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

在取得进展之后，SSE `error` 事件会携带一个编号为JSON的对象，同时还会附带一个额外的数字值`status`。这个事件取代了之前仅包含状态信息的事件。自定义响应体以及被抛出的诊断信息不会被复制到流中。对于失败的尝试，默认的错误代码为422（`Exhausted`）；对于模型不可用的情况，错误代码为503（`Unavailable`）；而对于取消操作，错误代码为499（`Cancelled`）。这些代码涵盖了运行过程中的各种故障情况。而身份验证相关的问题以及请求体限制则仍然由主机来处理。
