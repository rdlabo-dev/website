---
title: "定义共享作用域的工具"
sourceRevision: 97206de0bb03a1c679e7dc5c11fb6528b6378b8332c8fc072a41dd7c2baec7fd
---

## 查询空桌

本次请求只应访问顾客有权查询的餐厅。模型提供用餐人数，应用决定查询哪家餐厅。用 `inputSchema` 定义参数，用 `outputSchema` 定义公开结果。此处调用者提供正整数人数，并得到可用时段列表。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  kind: ToolKind.Read,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});
```

将时间从`tools: { tables }`传递到`createAgent`或[对 MCP 执行相同的查找操作。](mcp.md)。对于共享服务器的情况，每次请求时，都需要根据经过身份验证的调用者所提供的地址来解析时间。只返回调用者能够看到的时间点而已。

如果该函数不接受任何参数，则可以省略 `inputSchema`。Core 会提供一个空的对象模式，并且在调用该函数之前会拒绝处理多余的参数。这种查找方式不需要使用模式库。

```ts
import { ToolKind, tool } from '@agent-inside/core';

const listGroups = tool({
  kind: ToolKind.Read,
  description: 'List accessible groups.',
  execute: () => getGroups(),
});
```

## 仅在工具可用时提供

只需构建一次这些工具。每次请求时，只需加载当前的会员信息和场所信息，然后将这些信息传递给主机上下文。聊天功能以及MCP都会从同一映射中获取该上下文信息。

```ts
import { ToolKind, tool, type Tools } from '@agent-inside/core';
import { z } from 'zod';

type Context = { canViewTables: boolean; venue: Venue };

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    enabled: ({ canViewTables }) => canViewTables,
    execute: ({ guests }, { context }) => context.venue.findTables(guests),
  }),
} satisfies Tools<Context>;
```

使用应用自己的 `Venue` 类型。向两个构造函数传入 `tools`。手动管理访问权限时，使用 `agent.run(message, { context })` 和 `mcp.handle(request, { context })`。启用身份验证时，通过现有访问策略提供上下文。

对 MCP，请显式设置 `enabled`。要对所有已认证成员启用工具，请使用 `true`。对于普通公开工具，省略该设置即表示启用。同步谓词可能执行多次，请避免 I/O 和副作用。禁用的工具不会向模型展示，也不会出现在 MCP 列表中，且无法直接调用。请在服务中执行授权和目标检查。可用性检查只能缩小访问范围。

对话历史按实际可用的工具集划分。访问权限变更后，请隐藏旧对话记录并创建新线程。若同一组工具公开的记录发生变化，还要更改[作用域](http.md#per-user-tool-permissions)。

在每次向 `run` 或 `handle` 传递时，都传递相同的私有 `context`。将历史记录的范围限定在同一位授权用户上。在分类和生成之前会检查可用性。

## 查询变更的影响

顾客问“四个人要多少钱？”预订服务给出的四人报价为 19,500 日元，比两人预订的 11,500 日元多 8,000 日元。在服务器上，针对顾客选择的预订，将现有的 `BookingService` 作为 `context.booking` 传入。其 `quote` 方法会读取当前预订并计算新的总价，不保存任何更改。

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService; canChange: boolean }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  enabled: (context: BookingContext['context']) => context.canChange,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  async preview({ guests }, { context }: BookingContext) {
    const { revision, date, current, totalJPY } = await context.booking.quote(guests);
    return {
      revision, summary: `Change the booking for ${date}?`,
      changes: {
        guests: { before: current.guests, after: guests },
        totalJPY: { before: current.totalJPY, after: totalJPY },
      },
    };
  },
  execute({ guests }, { context, expectedVersion, idempotencyKey }) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing approval data');
    return context.booking.change(guests, { expectedVersion, idempotencyKey });
  },
  toModelOutput: receipt => ({ guests: receipt.guests, totalJPY: receipt.totalJPY }),
});

const bookingTools = { update: updateBooking };
```

每次循环时，将`bookingTools`作为`tools`通过，并供应[上下文](http.md#per-user-tool-permissions)。对于“更改为三个”的操作，请输入[暂停以等待确认](confirmation.md)并显示已返回的更改。将修订记录绑定到预订和报价价格中。经批准后，`booking.change`必须重新检查访问权限，验证修订记录，并在同一交易中对同一幂等密钥应用一次更改。服务将以日元返回确认的客人人数和总计。只有回执上的这两个字段会用于输出验证。

仅指定 `preview` 时，聊天智能体通过相同的 `enabled` 检查提供读取工具，变更则必须经过审批。报价不会创建待审批请求。用户明确请求变更时会重新报价。

仅当所有显示字段都能安全地向模型和调用者公开时，才可省略 `approval`。如果预览仅用于确认，请保留 `approval: 'required'`。显式指定任何审批策略都会禁用自动发布。MCP 和 `bindTools` 只公开显式注册的条目。

如需单独估算，请为其注册一个带有独立访问检查的读取操作，并将定价逻辑与该操作共享。这还允许 MCP 客户端请求估算。请参阅 [项目访问权限](../../examples/typescript/access.mjs)。聊天系统会将操作名称以 `preview_` 前缀表示，并保留前 64 个字符。请在此限制内选择不同的名称。

由于这两种操作都是可用的，该框架指出，可以直接进行显式的更改，无需先进行预览操作。当需要确认时，系统会提供相应的提示。仅进行读取操作时，则不需要调用任何隐藏的操作。也不需要配置任何提示信息。这些描述有助于用户做出选择。不过，它们无法明确用户的意图。在主机发出执行请求之前，应避免进行任何立即性的修改。那些需要审批的更改则应该暂时保留下来，直到得到批准后再进行处理。

读取使用该操作的输入验证和预览。它只返回摘要、更改和警告。它永远不会消耗批准或调用 `execute`。将这些显示字段视为每个收件人的公共字段。为预览提供只读服务。回调是应用程序代码，库无法阻止它发送邮件或向卡片收费。

请将`summary`用作目标。将影响决策的相关信息放入`changes`中。每个条目都包含`before`、`after`，或者两者都有。嵌套值可以同时包含截止日期、时区和费用等信息。对于不确定的情况，比如无法保证的配送时间，可以使用`warnings`来表示。对于未知的值，可以省略它们，而不是将其视为零。在确认之前，还需要告知客人任何相关的副作用或注意事项。

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

请比较该主机所显示的支出限制与实际数值19,500日元。即使该模型显示的数值有所不同，也请进行这样的比较。

## 内置查询

对于那些依赖于当前请求的数据，需要明确选择“启用”选项。

```ts
import { currentSelection, previousRead } from '@agent-inside/core/tools';

type Context = { shop: string | null; counts: ReadonlyMap<number, { total: number }> };
const tools = {
  selectedShop: currentSelection((ctx: Context) => ctx.shop),
  explainCount: previousRead({
    description: 'Explain a count from a past reply.',
    history: (ctx: Context) => ctx.counts,
    project: row => row ? String(row.total) : 'Count unavailable.',
  }),
};
```

仅提供此请求授权的观察结果。未知的 `readTurn` 指标或明确的 null 将 `undefined` 传递给 `project`。省略该字段将失败验证。不会替换其他轮次。将聊天中的私密历史记录保留。使用 `enabled` 将查询限制在当前用户范围内。

## 可移植工具

与`tool`在`@agent-inside/core`中定义共享操作。只有当适配器需要直接调用这些操作时，才从`@agent-inside/core/tools`导入`bindTools`。这个辅助入口点会加载Zod。使用与`createAgent`相同的工具映射。映射的键表示操作的名称。两者都使用相同的模式以及确认检查机制。

```ts
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { bindTools } from '@agent-inside/core/tools';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const inventory = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});

export const tools = { inventory };
export const operations = bindTools(tools);
```

使用 [Agent Inside 授权](../../sdk/typescript/auth/README.md) 时，在每个工具上设置 `enabled`。原始适配器使用 `operation.enabled(context)` 进行过滤，并将相同的可信赖 `context` 传递给 `operation.execute`。操作在验证、批准或执行前再次进行检查。

将 `tools` 直接传给 `createAgent({ model, tools })` 或 `createMcpServer({ name, version, tools })`。共享映射必须避开智能体的保留名称 `ask_user`、`answer_question` 和 `explain_blocker`。MCP 专用映射没有这一限制。

用 `ToolContext<Services>` 声明每个处理程序的依赖项。如果映射中包含库存和定价处理程序，TypeScript 就要求执行上下文同时提供这两项服务。两条路径都描述 Zod 转换前的输入，并在每次调用时验证一次。MCP 客户端可以依赖默认值的地方，严格的模型模式可能要求显式传值。

在模型调用中，如果某个字段在 Zod 尝试处理之前未被声明，那么 `z.object()` 会直接拒绝该字段的处理。这包括嵌套对象以及数组中的字段。对于存在重叠的对象变体，可以使用 `z.discriminatedUnion()` 与字面量或枚举标签一起使用。在普通的 `z.union()` 中，验证器甚至可以强制转换或替换字面量值。如果某个候选分支能够忽略某个字段，那么该调用就会被拒绝。对于无标签联合类型，解析结果也必须保留传入的字段。例如，回退逻辑不能将 `[{ booking: "K8" }]` 转为 `["current"]`。如需重命名字段，请在处理函数内完成。如果批次在验证前被拒绝，且无标签联合类型中的对象或数组含有无法核实的字段，智能体会要求用户澄清。对于故意需要开放的对象，可以使用 `z.looseObject()` 或 `.catchall()`。

如果某个操作或提议中包含了一个未明确说明的字段，那么相关人员可以要求进行澄清。在用户提供新的输入之前，系统无法再次尝试执行该操作，也无法删除该字段。对于已明确说明的字段，如果其值不正确，仍然可以在该操作过程中进行修正。

适配器作者也可通过 `operations` 访问每个操作的名称、`kind`、描述、`parameters` 中的 JSON Schema 以及 `execute(args, { context, abortSignal })`。参数无效时返回 `undefined`，不调用处理程序。可在执行选项中传入 `onInvalidArguments(fields)`，以区分参数无效与处理程序主动返回 `undefined` 的情况。该回调只接收已声明的顶层字段名，若发生对象级错误，收到的可能是空数组。操作强制执行审批和 [相同的输出策略](conversations.md#actions-and-existing-tools)。适配器必须自行验证调用者的身份，并选择已授权的工具。对于 Streamable HTTP，将同一映射传给 [createMcpServer](../../sdk/typescript/mcp/README.md)。MCP 适配器将模型执行与计量交由外部客户端负责。

使用 `tool` 从 `@agent-inside/core` 来定义所有的本地操作。AI SDK 适配器负责处理模型调用以及模式转换工作。Core 会验证所提出的参数，并确保执行过程在主机上顺利进行。请为写入操作选择一个 [操作](conversations.md#actions-and-existing-tools)。

像网络搜索这样的由提供商提供的工具可以远程运行。只需将调用者可能需要的那些功能提供给提供商即可。由于应用程序无法在远程执行之前执行这种检查，因此那些有SDK审批要求的提供商工具会被拒绝注册。

根节点`tool`可以接受标准模式验证器，这些验证器还会暴露一个JSON输入模式。它可以在没有Zod或AI SDK的情况下正常工作。而来自`@agent-inside/core/tools`的`pageCursor`则仍然是一个Zod模式，可以用于Zod对象中。

## 可移植工具中的日期

使用 `z.iso.date()` 作为预订日期。聊天和 MCP 会传递相同的 ISO 值，例如 `2026-12-20`。在预览中显示该值，以便批准更改的人员看到具体会更新哪一天。

对于相对请求，请从可信赖的应用状态中提供所选场所的营业日期。例如，一家餐厅在午夜后仍为周六的顾客提供服务，可以使用以下上下文。

```ts
await agent.run('How many bookings tomorrow?', {
  instructions: 'Business date: 2026-12-19 (Saturday). Weeks start Monday.',
});
```

如果业务日期或参考信息不清晰，在查询预订之前请先索要缺失的详细信息。结构化数据模型会检查日期的格式。应用程序仍必须执行可用性和其他业务规则。

### 核实用户提供的值

在工具架构中，需要描述每个字段的含义，并明确何时将这些字段留空。例如，要区分实际库存数据与目标值或拟议中的变更数据。在执行之前，会先对拟议的值进行验证，确保其与之前的对话内容一致。对于敏感数据，还需要提供其来源信息。同时，要确保这些数据确实存在于请求中，并且符合工具中的记录、单位以及业务约束条件。

## 跨请求共享工具

在聊天和 MCP 中复用同一份 `tools` 映射。从当前请求解析服务和权限。将共享对话历史绑定到服务器确定的所有者作用域。访问权限改变时，更新成员资格的修订版本。

```ts
const agent = createAgent({ model, tools });
await agent.run(message, {
  context: services,
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

要直接调用，从`@agent-inside/core/tools`导入`bindTools`。

```ts
const [lookup] = bindTools({ stock });
const result = await lookup.execute({ sku: 'red' }, { context: services });
```

在服务中保留记录检查，带分页的读取会在每页重新检查访问权限，如有更改，请使用[审批和恢复](confirmation.md)。

### 使用现有的 AI SDK 模型和消息表

当提供方支持结构化输出时，请使用`aiSdkDecisions(model)` from `@agent-inside/core/ai-sdk`。这种模型有助于分类和审核，同时还能提升对话的使用效率。

对于已经拥有聊天记录的应用程序来说，可以按照时间顺序加载授权的行数据。每个请求对应一个适配器。每行数据都包含一个唯一的字符串ID、用户或助手的角色信息，以及文本内容。

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools }).threads({ conversations: history.conversations })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

这个临时线程ID属于该请求。请将新的消息对以及所有新的检查点数据，原子性地保存为与您所读取的版本一致的格式。如果找不到可以替代的版本，那么可以保留之前的检查点数据。该检查点数据引用了一个辅助行ID。请加载包含该行的完整消息对。为了处理中断或恢复操作，建议使用可靠的ThreadStore来存储这些数据。

### 读取长文档

在读取工具中，使用来自`@agent-inside/core/context`的`textPage(source, offset)`。可以接受一个可选的、从零开始的整数偏移量。告诉模型将返回的`nextOffset`保持不变，继续处理下一页的内容，同时保持相同的文档版本和过滤条件。空光标表示数据的结束。每次读取时都需要重新检查访问权限。默认的8 KiB预算中包含了JSON的编码信息以及光标信息。可以使用第三个参数来为其他数据留出空间。页面只是其中的一部分内容，因此无法得到整个源数据的统计信息。

当路由选择使用AI SDK路径进行读取时，如果`nextCursor`中有非空的数据，或者`nextOffset`是一个正整数，那么该读取操作就可以继续被其他调用所使用。模型可以从当前页面开始进行响应。每进行一次额外的调用，都需要进行再次处理，并且这些调用数量也会计入限制时间内可以进行的调用次数。

对于持续变化的列表，请使用来自 `@agent-inside/core/tools` 的 `pageToolResult(await search(filters), cursor)`，在 **每次调用** 时执行授权和数据获取。较小的 JSON 结果会原样返回。较大的结果则通过 `text` 返回 JSON 摘录，并提供不透明的 `nextCursor`。请指示模型保持筛选条件不变，在 `restarted` 为真时丢弃先前摘录，游标为 null 时停止。请采用确定性的排序。游标可检测内容变化，但不授予访问权限。

使用输入名称 `cursor` 进行自动重启处理。在一个轮次内，重启会替换相同工具的先前页面，并过滤模型输入和已保存的对话证据。执行日志仍会记录每次读取。五个步骤允许在不需要重试的情况下进行四个页面请求和一个回答。可见工具的数量不会改变步骤限制。对于较大的比较，返回工具的简洁投影或汇总。缺失的页面无法支持完整的总和。

对于返回大JSON值的读取，在其定义上设置`paginate: true`。聊天和MCP工具随后接受可选的`cursor`，并以直接绑定的方式返回相同的页面。对于原生游标，请取消此选项。对于自定义读取，使用`@agent-inside/core/tools`中的`pageCursor`作为`cursor`字段的结构体。自动分页接受带有字段级检查的已关闭或剥离对象结构体。对于整对象细化，打开对象或自定义游标，请明确使用`pageToolResult`，以免传输字段满足业务规则。

### 操作标识与通知

模式转换后，已批准操作的输入仍须为普通 JSON。集合使用数组，日期使用 ISO 字符串。从批准到调度期间，对象键顺序可以变化，但数组顺序必须保持一致。回执只能用一次。绑定操作的可选 `onActionStart` 只用于尽力发送通知，即使抛出异常或返回被拒绝的 Promise，也不会阻止写入。所有准入决策都应放在授权和审批回调中。

## 验证公开结果

在翻页、历史记录或发送至聊天和 MCP 之前，将 `outputSchema` 设置为可移动读取器，以验证或转换其结果。该结构体可以是任何 Standard Schema 验证器，包括异步验证器。验证失败将保留结果。

```ts
const stock = tool({
  kind: ToolKind.Read,
  description: 'Check warehouse stock',
  inputSchema: z.object({ sku: z.string() }),
  execute: ({ sku }) => inventory.find(sku),
  outputSchema: z.object({ quantity: z.number().int() }),
});
```

对于操作来说，`outputSchema`只会验证由`toModelOutput`明确选中的字段。如果在写入之后进行投影或验证失败，那么独立调用以及MCP调用所得到的结果就只有`{ status: 'completed' }`而已。对于聊天功能，建议使用[操作回复](conversations.md#actions-and-existing-tools)。提案无法拥有输出模式。

## 将界面限制在当前店铺

服务员可以查询库存，经理还可以预留酒品。聊天和 MCP 共用一份工具映射。用 `enabled` 检查调用者是否属于当前门店。[如何迁移现有工具？](tool-migration.md)

定义一次操作。有关写入，请参阅“[审批和恢复](confirmation.md)”。

可为工具设置面向用户的 `title`。在 `tool.started` 和 `tool.completed` 事件中使用 `event.title ?? event.name`。若提供了 `interrupt.title`，请将其显示在审批摘要、变更和警告上方。调用仍使用映射键。MCP 客户端通过 `tools/list` 收到同一标题。

每次运行时通过 `context` 传入可信服务。界面需要自定义请求模式、带类型的回复或逐请求授权时，可以使用可移植的读取工具。服务器在身份验证后提供可信的门店服务。

```ts
import { createAgent } from '@agent-inside/core';
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

type Shop = { name: string; canReadInventory: boolean; count(item: string): Promise<number> };
const stock = tool({
  enabled: (context: Shop) => context.canReadInventory,
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

// Resolve access from the trusted request context on every turn.
type CurrentAccess = () => Promise<{ shop: Shop } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  const agent = createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock },
  });
  return async (request: Request) => {
    const access = await currentAccess();
    if (!access) return new Response('Forbidden', { status: 403 });
    return agent.handle(request, { context: access.shop });
  };
}
```

已认证的店铺服务拥有查询权限。只有当当前店铺是目标时才进行注册。如果请求可以指定其他店铺，请在返回库存前使用应用中的现有目标检查。

该屏幕使用已验证的 `{ stock: 12 }` 作为审查答案的证据。相同工具会直接通过 MCP 返回记录。每次轮到时都向 `handle` 传递新的上下文。参见 [自定义请求](screen.md#custom-requests)。

### 审核相关查询

分组列表可以返回店铺查询能够接受的 `groupId`。请描述工具的用途，声明输入和公开输出。例如，审核模型可以看到某一步骤中可用查询的以下签名。

```text
listGroups() -> { groupId, name }[]
listStores(groupId) -> { storeId, name }[]
getStock(storeId) -> number
listTags() -> string[]
```

当有多个读取操作可用，且至少有一个读取操作声明了公共的输出模式时，直接方式以及AI SDK代理就能推断出这种上下文。摘要中列出了字段名称、基本类型以及数组信息。不过，记录的值则被省略了。满足这些条件的只读目录，其选择权仍然属于生成方，因此模型可以从这些前提条件开始构建。而混合目录则保持其原有的分类方式。

审核员只有在摘要的长度在4,096个UTF-16编码单元以内时，才能收到该摘要。这里，每个以JSON编码的签名都算作一个单位，另外还算一个分隔符。如果省略了较长的摘要，那么无论是第一次选择还是步骤限制都不会发生变化。

匹配字段名称并不会赋予任何权限。请确保在应用程序中验证所请求的记录。如果没有任何授权来源能够确认该记录的有效性，那么智能体员可以解释这种限制情况。如果多次查询都未能找到该记录，那么就需要进行进一步的解释。如果还需要进行进一步的查询，那么就需要为这一步保留相应的时间来处理这个问题。
