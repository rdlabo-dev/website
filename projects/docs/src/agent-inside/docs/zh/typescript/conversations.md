---
title: "对话"
sourceRevision: ede6a13742be877dbc07755befc5666e8dd1647e22d347124bedb609bba4c19b
---

[首次查询空位](README.md#ask-about-a-table)后，助手才能理解“六人呢？”。即使两次提问来自不同的 HTTP 请求，也要把它们保存在同一对话中。

### 继续会话线程

在命令行界面中，可以使用 handle 来操作相关事务；或者，只需在服务器会话中保存 ID 即可。这两种方式都使用相同的执行队列和历史记录。而独立的 `agent.run(message)` 则会创建一个新的线程，并返回该线程的 ID。

```js
const thread = agent.startThread();
const first = await thread.run('A table for four tonight?');
if (first.finishReason === 'completed') {
  const resumed = agent.resumeThread(first.threadId);
  await resumed.run('For six?');
  await agent.run('And for five?', { threadId: first.threadId });
}
```

在配置 `storage.conversations` 时，需要提供经过身份验证的主体或可信的权限范围。在共享服务器上，将 `{ scope: [tenantId, userId] }` 传递给两个处理工厂，或者直接传递给 `agent.run`。请确保处理过程是私有的。在每次运行时，都需要绑定当前的 `context`、`allowedTools`、`budget` 和 `signal`。如果检测到未知的 ID 或权限范围不匹配，则会返回 `thread_not_found`。[HTTP 示例](http.md#share-one-agent)

### 持久化对话

默认情况下，该代理会在内存中保存最近100个已保存的聊天记录。要更改该功能的能力限制，请从根包中导入`memoryThreadStore`，然后设置`storage: { conversations: memoryThreadStore(500) }`。这样做可以限制聊天记录的数量，而不会影响字节数或计费账户的相关设置。重启后，本地历史记录会被清除。如果某个聊天记录被清除，那么在进行推理之前，系统会返回`thread_not_found`的值。

将持久化集合从 `storage.conversations` 持久化到 `ThreadStore`，其中 `load(key)` 和 `save(key, snapshot)` 也参与其中。将密钥视为不透明的，并持久化不透明的字符串，包括检查点信息。对于共享同一存储对象且密钥被序列化的情况，可以在一个隔离环境中进行处理。在多个 worker 之间，需要在每个共享相同存储对象的实例上实现 `ThreadStore.withLock`。例如，如果一个存储是由具有锁定的服务所支持的，那么就可以将该任务委托给该服务来处理。

```ts
const conversations: ThreadStore = {
  load: (key) => db.load(key),
  save: (key, snapshot) => db.save(key, snapshot),
  withLock: (key, work) => locks.exclusive(key, work),
};
```

请使用来自`@agent-inside/core/testing`的合规性辅助工具来验证自定义项`ThreadStore`或`BudgetStore`是否符合要求：

```ts
import { testThreadStore, testBudgetStore } from '@agent-inside/core/testing';

await testThreadStore(() => createMyThreadStore(), { requireLock: true });
await testBudgetStore(() => createMyBudgetStore());
```

使用隔离的测试存储。这些检查会写入合成记录，且只验证单个存储实例。请单独测试多个工作进程之间的协调。可运行的 SQLite 示例以及 PostgreSQL、Cloudflare D1 和 Redis 持久化方案见[存储食谱](store-recipes.md)。

可选的锁定功能适用于数据的加载、推理、工具调用以及保存等操作。需要使用整个不透明的锁来锁定资源，直到回调操作完成为止。即使出现失败情况，也应立即释放锁。可以通过连续使用锁来续订租约。切勿让数据库在出现冲突后再次尝试调用回调函数，因为此时数据库可能已经向其他服务写入了数据。如果没有共享锁，不同的工作线程可能会互相覆盖彼此的更新结果。必须确保在存储中实施适当的保留策略。

请尝试在本地重新启动系统。将文件保存为“`resume.mjs`”，并将其放置在包目录中。在执行完[离线配置](../../README.md#try-it-offline)之后，再运行“`node resume.mjs`”。这样会创建一个私有的临时目录，在演示结束后，该目录会被删除。

```js
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { fileThreads } from './examples/typescript/file-threads.mjs';
import { tools } from './examples/typescript/support/inventory.mjs';
import { localProvider as provider } from './examples/typescript/support/local-provider.mjs';

const dir = await mkdtemp(join(tmpdir(), 'stock-'));
async function connect() {
  return createAgent({ model: aiSdk(provider), tools, storage: { conversations: await fileThreads(dir) } });
}
try {
  const first = await (await connect()).run('red', { scope: ['local'] });
  const restarted = await connect();
  const next = await restarted.run('blue', { scope: ['local'], threadId: first.threadId });
  console.log(next.finishReason, next.threadId === first.threadId);
} finally {
  await rm(dir, { recursive: true, force: true });
}
```

预计会看到 `completed true`。[节点文件存储](../../examples/typescript/file-threads.mjs) 采用原子文件替换机制，使用一个写入器以及一个带有版本信息的快照字符串来存储数据。它存储的是纯文本数据。在生产环境中，需要控制数据的保留时间，保护存储的数据，并协调不同进程之间的写入操作。同时，还需要单独保存 [用量](usage.md)。

### 操作与现有工具

将[迁移 SDK 处理程序](tool-migration.md)传递给Core的构建器。使用[持久的交流/对话](confirmation.md)来获取人工审批。该审批仅适用于所展示的操作版本。

假设餐厅还允许员工预留瓶装酒。从现有的 `model`、`stock` 读取操作和当前登录用户的库存服务开始。从 `@agent-inside/core` 导入 `createAgent`、`tool` 和 `ToolKind`，从 `zod` 导入 `z`。在 `stock` 旁添加 `reserve`。键即为工具名称。`ToolKind.Read`、`ToolKind.Proposal` 和 `ToolKind.Action` 的值分别与 `'read'`、`'proposal'` 和 `'action'` 相同。使用不带执行处理程序的 `ToolKind.Proposal` 准备草稿。聊天返回 `Proposal prepared. No action taken.` 写入时要核实通过身份验证的确认信息是否与具体参数完全一致。授权、回执到期和幂等性由宿主负责。

```js
const reserve = tool({
  kind: ToolKind.Action,
  description: 'Reserve bottles',
  inputSchema: z.strictObject({ sku: z.string(), quantity: z.number().int().positive() }),
  outputSchema: z.object({ quantity: z.int().nonnegative() }),
  approval: 'required',
  async preview({ sku, quantity }) {
    const stock = await inventory.find(user, sku);
    if (!stock || quantity > stock.available) throw new Error('Insufficient stock');
    return {
      revision: stock.version,
      summary: `Reserve ${quantity} bottles of ${sku}?`,
      changes: { available: { before: stock.available, after: stock.available - quantity } },
    };
  },
  execute: (args, { idempotencyKey, expectedVersion }) =>
    inventory.reserveOnce(user, args, { idempotencyKey, expectedVersion }),
  toModelOutput: result => ({ quantity: result.quantity }),
  reply: result => `Reserved. ${result.quantity} bottles remain.`,
});
const agent = createAgent({ model, tools: { stock, reserve } });
```

该操作会在当前轮次结束后终止。当`execute`成功执行后，运行时间会返回`Action completed.`，或者`reply(result)`所指定的字符串。请仅选择与公共数据相关的内容作为文本内容。该操作之后不会再有任何模型调用发生。

上面的例子在您执行[通过锁定存储机制来启用中断功能](confirmation.md)之前，会返回`Confirmation required. No action taken.`。在获得批准之后，运行时会再次检查预览结果，然后再执行写入操作。对于需要输入内容的应用程序回复，可以使用[结构化的终端工具](structured.md)。

使用 `tool` 来定义应用程序工具，这些工具来自 `@agent-inside/core`。该适配器会拒绝那些需要 SDK 批准的本地 SDK 处理程序和提供程序工具。

对于每次并发读取操作，应返回独立的值。如果某个异步处理程序重新使用了可变的缓冲区，那么在获取结果之前，需要先复制该缓冲区的内容。另一个处理程序可能会在运行时获取结果之前覆盖该缓冲区的内容。在并行模型下，当任一读取操作是异步的时，Core会拒绝重复使用同一个顶层结果对象。不过，这种检查方式无法检测到共享的嵌套缓冲区。因此，也需要通过类似`return structuredClone(buffer)`的方式来处理这些缓冲区。

从读取操作中返回原始值 JSON。在模型反馈中，日期会被转换为UTC格式的ISO字符串，同时历史记录也会被保存下来。对于具有自定义`toJSON`方法的项目对象，可以自行将其转换为公共字段。在AI SDK适配器上可以创建一个公共的读取包装器，该包装器可以从`retain`中返回`undefined`，从而避免在未来历史记录中记录该调用及其结果。不过，这种方式仍然会将结果暴露给当前模型，同时仍然保留所有相关的主机引用。

### 对话结果

`run` 的结果为 `RunResult`。代理和线程也都会将 `runStreamed` 作为进度事件的标识。最终的事件以及结果承诺都发生在同一轮次中。这些事件描述的是执行过程，而不是令牌的增量变化。

```js
const { events, result } = thread.runStreamed('Check again');
for await (const event of events) console.log(event.type);
const turn = await result;
if (turn.finishReason === 'completed') console.log(turn.text);
else console.error(turn.errorCode, turn.text);
```

`text`是答案，或者是一个英文形式的错误信息。只有完成了一轮操作后，历史记录才会被更新。在显示答案之前，请先检查`finishReason`。无效的配置可能会导致错误。请检查`usage.totalTokens`、`usage.cost`和`usage.calls`，以了解本次运行的情况；同时，请查看`budget`以获取账户余额的信息，再查看`trace`来了解模型选择、相关操作以及工具调用的情况。对于客户JSON，请使用`toResponse()`。有关输入的终端命令和屏幕显示信息，请参考[有组织的回复](screen.md#structured-replies-in-the-restaurant-app)。
