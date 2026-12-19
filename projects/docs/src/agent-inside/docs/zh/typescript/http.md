---
title: "HTTP"
sourceRevision: b2d1e05bff88bf5bc86053e87684b6e64f4b26b2448ba1534bb4d586cc85f632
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

每个工作进程只注册一次模型和工具，并绑定对话存储。处理请求时，先验证用户身份并解析其权限，再向 `run` 传入私有上下文。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Server startup
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock } }).threads(storage);

// Called for each authenticated POST
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Pick<Services, "inventory">,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    context: { ...context, canReadStock },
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

每次请求（包括审批和恢复）都从已认证会话推导 `scope`。包含租户、用户、选定资源和撤销或重新发放时会更新的成员资格修订版本。每次请求绑定新句柄。

快照传入私有对象，访问权限会变化时传入函数。Core 获取锁后调用该函数，并在调度前重新检查可用性。返回 `null` 拒绝本轮，包括相同工具改为操作不同记录的情况。原始服务在本轮始终保持绑定。

```ts
const { tenantId, userId, shopId, revision } = session;
const scope = [tenantId, userId, shopId, revision];
const context = async () => {
  const member = await membership(tenantId, userId, shopId);
  return member?.revision === revision ? member.services : null;
};
return agent.handle(request, { scope, context });
```

在库存工具上设置 `enabled: (ctx: Shop) => ctx.canReadStock`。已禁用的工具无法被发现或直接执行。提交写入前，在服务中验证记录归属并重新检查可能变动的权限。

智能体按实际工具名称划分历史，与顺序无关。权限变化后请开启新聊天。同一工具公开不同记录时，要使历史失效，可在 `scope` 中加入权限版本，并设置稳定的 `budget.accountId` 以沿用同一计费账户。旧记录仍遵循存储保留策略。

当访问方式发生变化时，需要清除聊天ID，并隐藏之前的聊天记录。如果服务器首先检测到数据不匹配的情况，那么就会返回404错误。此时，需要清除该会话的无效ID，然后让用户通过下一个消息重新开始聊天。切勿自动重复发送已写入的数据。请保持相同的计费账户不变。

## 向查询传入私有上下文

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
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

在预订流程中，已登录的用户会立即收到选择预订的提示，不消耗任何 token。选好预订后，同一个基于模式的客户端会收到确认请求。只有在对应的线程中明确批准后，用餐人数才会改变。参见[上线前检查](examples.md#take-the-booking-example-to-production)。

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

标准对话中，`agent.handle(request, { context })` 协商使用 JSON 或 SSE。请提供与 `run` 相同的可信作用域。带类型的数据请使用 `run` 和显式输出投影。

自定义请求体应在处理程序中验证输入并将消息传给 `agent.run`。自定义回复使用 [带类型的输出](structured.md)，标准 JSON 端点使用 `agent.handle(request, { context })`。

### 转换助手错误

对于`agent.run()`，在显示`turn.text`之前，请先检查`turn.finishReason`。如果检查失败，那么返回的对话状态将保持原样，且所消耗的时间也会包括已经完成的工作。HTTP处理程序会返回相应的错误响应，并跳过会话的保存操作。如果缺少某个评审记录，则表现为`unavailable`。如果某个提案被多次拒绝，那么最终的结果则表现为`exhausted`。

默认错误包含稳定的 `code` 和英文 `message`。在客户端从 `@agent-inside/core` 导入 `AgentErrorCode` 即可进行翻译。例如，HTTP 429 可能表示 `BudgetBusy`（尚有待结算的预留额度）、`BudgetExceeded`（无剩余额度）或 `RateLimited`（请求过于频繁）。应用知道何时重置额度。

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

在取得进展之后，SSE `error` 事件会携带一个编号为JSON的对象，同时还会附带一个额外的数字值`status`。这个事件取代了之前仅包含状态信息的事件。自定义响应体以及被抛出的诊断信息不会被复制到流中。对于失败的尝试，默认的错误代码为422（`Exhausted`）；对于模型不可用的情况，错误代码为503（`Unavailable`）；而对于取消操作，错误代码为499（`Cancelled`）。这些代码涵盖了运行过程中的各种故障情况。而身份验证相关的问题以及请求体限制则仍然由主机来处理。
