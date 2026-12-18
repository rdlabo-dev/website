---
title: "定义共享作用域的工具"
sourceRevision: 4892036d0fdfeaa8c992d11a83de69583ac794308caf450fd9b9328c6473f843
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

请使用应用程序的`Venue`类型。在这两个构造函数中传入`tools`参数。对于手动访问，可以使用`agent.run(message, { context })`和`mcp.handle(request, { context, allowedTools: ['tables'] })`。如果需要进行身份验证，则通过现有的访问策略来提供相关上下文信息。

如果希望让工具处于默认状态，则可以省略 `enabled`；如果想要禁用某个工具，则可以使用 `false`。同步谓词可以多次执行。请确保工具不涉及任何I/O操作或副作用。被禁用的工具会在模型和 MCP 列表中隐藏起来，同时也会阻止对它们的直接调用。请确保在你的服务中实施授权和目标检查机制。可用性只能限制访问权限而已。

在 [手动授权](http.md#per-user-tool-permissions) 的情况下，仅更改 `enabled` 就能使对话中的工具结果更早地得到更新。当权限发生变化时，需要更新 `allowedTools`，隐藏旧的记录，然后开始一个新的对话。如果相同的工具会显示不同的记录，那么也需要在 `scope` 中更改权限版本。经过身份验证的代理会根据有效的工具列表来划分历史记录。

对于[自定义界面](screen.md)，请将相同的主机上下文传递给`prepare`。对于回复计划，每次调用`run`或`handle`时，都提供相同的`context`。将历史记录限制在同一授权用户范围内。在分类和生成之前，会先检查其可用性。

## 查询变更的影响

顾客问“四个人要多少钱？”预订服务给出的四人报价为 19,500 日元，比两人预订的 11,500 日元多 8,000 日元。在服务器上，针对顾客选择的预订，将现有的 `BookingService` 作为 `context.booking` 传入。其 `quote` 方法会读取当前预订并计算新的总价，不保存任何更改。

```ts
import { ToolKind, tool, createToolCatalog, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  approval: 'required',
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

const bookingTools = createToolCatalog({
  update: {
    tool: updateBooking,
    permissions: ['booking.change'],
    preview: { permissions: ['booking.view'] },
  },
});
```

请将 `bookingTools` 转换为 `tools`，使用您的 [认证策略](../../sdk/typescript/auth/README.md#in-app-conversations)。如果希望将其更改为三个，则使用 [等待确认](confirmation.md)，并展示所返回的更改内容。将修订版本与预订信息和报价价格关联起来。在获得批准后，`booking.change` 必须重新检查访问权限，确认修订版本，并在同一交易中，使用幂等密钥对每个标识符进行更改。该服务会返回已确认的客人数量以及总金额，以日元为单位。只有这两个字段需要经过验证才能输出。

对于可重复使用的条目，可以使用 `satisfies ToolRegistration` 来自 `@agent-inside/core` 来同时检查这两个权限，同时保留所推断出的预览名称。内联条目则不需要任何注释。

该操作中的回调函数负责计算各种效果。在目录中，有名为`preview`的策略，它包含了一个名为`preview_update`的读取操作。如果希望保持审批信息的私密性，可以省略该策略。如果名称冲突，则会导致注册失败。在具有作用域的目录中，需要为该读取操作指定自己的作用域，并在共享的`authorize`回调函数中检查两个名称是否一致。详见[项目访问权限](../../examples/typescript/access.mjs)。

由于这两种操作都是可用的，该框架指出，可以直接进行显式的更改，无需先进行预览操作。当需要确认时，系统会提供相应的提示。仅进行读取操作时，则不需要调用任何隐藏的操作。也不需要配置任何提示信息。这些描述有助于用户做出选择。不过，它们无法明确用户的意图。在主机发出执行请求之前，应避免进行任何立即性的修改。那些需要审批的更改则应该暂时保留下来，直到得到批准后再进行处理。

对于自定义的名称、独立的预测结果，或者传递给`catalog.read`的数据，在注册权限之前，需要先获取`quote: previewOf(updateBooking)`的值。从`@agent-inside/core/tools`中导入`previewOf`。显式的别名具有独立的描述。

该读取功能会执行相同的输入验证、审批流程以及预览功能。它只会返回摘要、修改内容以及警告信息。该功能不会消耗任何审批结果，也不会调用“执行”功能，即使审批是可选的也是如此。可以将这些显示字段视为对每位接收者都是公开的。在那些不安全的情况下，可以省略该读取功能。为政策和预览功能提供只读服务。回调功能属于应用程序的组成部分，而库无法阻止其发送邮件或扣款操作。

请将`summary`用作目标。将影响决策的相关信息放入`changes`中。每个条目都包含`before`、`after`，或者两者都有。嵌套值可以同时包含截止日期、时区和费用等信息。对于不确定的情况，比如无法保证的配送时间，可以使用`warnings`来表示。对于未知的值，可以省略它们，而不是将其视为零。在确认之前，还需要告知客人任何相关的副作用或注意事项。

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

请比较该主机所显示的支出限制与实际数值19,500日元。即使该模型显示的数值有所不同，也请进行这样的比较。

## 内置查询

Core能够自动处理`z.iso.date()`字段中的相对日期，使用的是已配置的日历。无需使用任何日期工具。交易日和休市时间则取决于应用程序的业务规则。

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

仅提供当前请求有权访问的观察记录。`readTurn` 索引未知或显式指定为空值时，会将 `undefined` 传给 `project`。省略该字段会导致验证失败，系统不会用其他轮次代替。这些读取操作不声明权限。请将私密历史保留在聊天中，需要声明权限的工具请使用 `createToolCatalog`。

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

对于[Agent Inside Auth](../../sdk/typescript/auth/README.md)，需要像下面的屏幕示例那样，将每个受保护的工具都注册到`createToolCatalog`中。所有列出的权限都是必需的。多个工具可以共享这些权限。普通的`tool()`无法接受权限声明。原始`bindTools`适配器应该使用`operation.permits(permissions)`进行过滤处理，并将相同的`permissions`与`context`一起传递给`operation.execute`。在验证、批准或执行之前，会再次进行检查。

将 `tools` 直接传递给 `createAgent({ model, tools })` 或 `createMcpServer({ name, version, tools })`。共享映射必须避免使用代理所保留的命名空间 `other`、`ask_user`、`answer_question` 和 `explain_blocker`。仅限 MCP 使用的映射则不会使用这些命名空间。

使用 `ToolContext<Services>` 声明每个处理程序的依赖项。若映射包含库存和定价处理程序，TypeScript 会要求执行上下文提供这两项服务，并将 `allowedTools` 限定为该映射中的键。两条路径都描述 Zod 转换前的输入，并在每次调用时验证一次。即使 MCP 客户端可以依赖默认值，严格的模型模式也可能要求显式提供值。

在模型调用中，如果某个字段在 Zod 尝试处理之前未被声明，那么 `z.object()` 会直接拒绝该字段的处理。这包括嵌套对象以及数组中的字段。对于存在重叠的对象变体，可以使用 `z.discriminatedUnion()` 与字面量或枚举标签一起使用。在普通的 `z.union()` 中，验证器甚至可以强制转换或替换字面量值。如果某个候选分支能够忽略某个字段，那么该调用就会被拒绝。对于无标签联合类型，解析结果也必须保留传入的字段。例如，回退逻辑不能将 `[{ booking: "K8" }]` 转为 `["current"]`。如需重命名字段，请在处理函数内完成。如果批次在验证前被拒绝，且无标签联合类型中的对象或数组含有无法核实的字段，智能体会要求用户澄清。对于故意需要开放的对象，可以使用 `z.looseObject()` 或 `.catchall()`。

如果某个操作或提议中包含了一个未明确说明的字段，那么相关人员可以要求进行澄清。在用户提供新的输入之前，系统无法再次尝试执行该操作，也无法删除该字段。对于已明确说明的字段，如果其值不正确，仍然可以在该操作过程中进行修正。

适配器作者也可通过 `operations` 访问每个操作的名称、`kind`、描述、`parameters` 中的 JSON Schema 以及 `execute(args, { context, abortSignal })`。参数无效时返回 `undefined`，不调用处理程序。可在执行选项中传入 `onInvalidArguments(fields)`，以区分参数无效与处理程序主动返回 `undefined` 的情况。该回调只接收已声明的顶层字段名，若发生对象级错误，收到的可能是空数组。操作强制执行审批和 [相同的输出策略](conversations.md#actions-and-existing-tools)。适配器必须自行验证调用者的身份，并选择已授权的工具。对于 Streamable HTTP，将同一映射传给 [createMcpServer](../../sdk/typescript/mcp/README.md)。MCP 适配器将模型执行与计量交由外部客户端负责。

使用 `tool` 从 `@agent-inside/core` 来定义所有的本地操作。AI SDK 适配器负责处理模型调用以及模式转换工作。Core 会验证所提出的参数，并确保执行过程在主机上顺利进行。请为写入操作选择一个 [操作](conversations.md#actions-and-existing-tools)。

像网络搜索这样的由提供商提供的工具可以远程运行。只需将调用者可能需要的那些功能提供给提供商即可。由于应用程序无法在远程执行之前执行这种检查，因此那些有SDK审批要求的提供商工具会被拒绝注册。

根节点`tool`可以接受标准模式验证器，这些验证器还会暴露一个JSON输入模式。它可以在没有Zod或AI SDK的情况下正常工作。而来自`@agent-inside/core/tools`的`pageCursor`则仍然是一个Zod模式，可以用于Zod对象中。

## 可移植工具中的日期

将 `timeZone: 'Asia/Tokyo'` 设置在代理或 MCP 服务器上。继续在工具中使用 `z.iso.date()`。调用者可以输入 ISO 日期，如 `today`、`yesterday`、`tomorrow`、`month_start`、`month_end`，也可以输入日期范围，如 `{ dayOfMonth: 31, direction: 'next' }` 或时间段，如 `{ period: 'last_week', edge: 'from' }`。双向输入时，可以包含当前日期，也可以跳过该日期。处理程序和审批流程会接收 ISO 日期。对于字面日期，比如生日日期，可以使用 `z.iso.date().meta({ relative: false })`。工具外部的原始 Zod 模式保持不变。相对日期可以在对象属性中使用，包括嵌套对象、数组、可选字段以及可空字段。对于元组、记录以及递归模式，则需要提供具体的 ISO 日期。

默认情况下，时间格式为UTC，而一周从星期一开始计算。如果希望将时间调整至其他交易日，需要在调用时从可信的应用程序中获取`calendar: { today, timeZone, weekStartsOn: 0 }`的值。已保存的确认信息会保留其原始日期。营业日和节假日属于商业安排的范畴。在更改持久性操作的日期时，需要更新执行版本。

### 核实用户提供的值

在工具架构中，需要描述每个字段的含义，并明确何时将这些字段留空。例如，要区分实际库存数据与目标值或拟议中的变更数据。在执行之前，会先对拟议的值进行验证，确保其与之前的对话内容一致。对于敏感数据，还需要提供其来源信息。同时，要确保这些数据确实存在于请求中，并且符合工具中的记录、单位以及业务约束条件。

## 跨请求共享目录

如果 `inventory.read` 为所有被授权的查询操作提供相同的访问权限，那么可以使用与 [认证示例](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp) 中类似的权限映射机制。对于需要基于目标记录的访问操作，需要向 `createToolCatalog` 提供第二个参数。这种形式可以将工具与经过身份验证的拥有者绑定在一起。同时，可以将用户数据和服务保留在请求上下文中。这种以拥有者为中心的表单形式可以支持读取操作和操作操作。每个读取操作只需注册一次，这样就能确保其直接调用与某个权限策略相关联。

```ts
import { ToolKind, createToolCatalog, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  permissions: readonly string[];
  canRead(sku: string): Promise<boolean>;
  count(sku: string): Promise<number>;
};
const stock = tool({
  kind: ToolKind.Read,
  description: 'Count stock by SKU',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.count(sku),
});
const entries = { stock: { tool: stock, permissions: ['inventory.read'] } } as const;
const catalog = createToolCatalog<typeof entries, Services>(entries, {
  visible: (rule, services) => rule.permissions.every(name => services.permissions.includes(name)),
  async authorize(rule, input, services) {
    if (typeof input.sku !== 'string' || !(await services.canRead(input.sku))) {
      throw new Error('Access denied');
    }
  },
});
```

请使用 `createMcpServer({ name, version, catalog })` 作为工作区。在应用内聊天中，只需一次性创建代理角色，其名称为 `tools: catalog.tools`。将对话与服务器所指定的所有者关联起来，并在每次请求时生成唯一的成员身份。

```ts
await agent.run(message, {
  ...catalog.access(services, approve),
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

目录代理需要一个作用域，包括`startThread`和`resumeThread`。在会员信息发生变化后，需要创建一个新的作用域。原有的、未定义作用域的目录历史记录将无法访问。在没有所有权证明的情况下，不要将这些记录复制到新的作用域中。

如果未提供按请求执行的审批回调，目录就只允许读取。目录权限是应用策略的标签。宿主负责认证调用者，决定其有权访问哪些业务记录。

如果您的聊天记录已经选择了某个读取操作，请将该操作的已注册定义传递给`await catalog.read(stock, { sku: 'red' }, services)`。这样，就可以在与MCP相同的范围内检查模式、可见性以及实时权限。请使用原始的定义对象。对于未注册的读取操作或动作，将被拒绝。在将结果传递给模型之前，请只选择所需的字段。

对于共享的业务日历来说，需要在目录中设置`calendar: services => ({ timeZone: services.timeZone })`。`catalog.read`和`catalog.access`都会使用它，包括MCP目录适配器。只有当业务日期明确已知时，才需要设置`today`。

对于那些只能编辑其中一家店铺的用户来说，可以使用这些检查工具。

1. `visible(rule, services)`会检查是否有商店允许该操作。
2. `authorize(rule, input, services)`会检查特定的商店，如果不符合要求，则拒绝该商店的访问。如果检查成功，则不会返回任何结果。任何返回的值，包括布尔值，都意味着检查失败。可选的`scope(services, work)`可以将这些查询路由到主数据库中进行处理。
3. 对于某个操作来说，需要检查目标在`authorize`中。当主机负责整个确认流程时，可以使用`approval: 'not_required'`。那些需要单独进行确认的操作，无法通过目录回调来解锁。主机必须通过`catalog.access(services, approve)`来提供审批回调。只有在确认了该操作的合法性以及其参数有效之后，才能返回密钥。在目录处理该操作之前，配置好的预览审核功能必须允许该操作进行。而绑定在所有者身上的目录则不会接受那些被包裹在`approvedAction`中的操作，因为目录已经处理了相关的收据信息。
4. 批准后，运行时会在调度前再次检查权限。使用 `execute(input, { context, idempotencyKey })` 应用已批准的变更。
5. 恢复期间，目录会在 `scope` 中重新检查可见性和授权。原始输入可能已不可用。宿主的 `reconcile` 必须在身份验证确定的租户内查找该键，并检查当前用户是否有权访问对应回执。`authorize` 中原先对操作目标的检查并不授予回执访问权。

在商业交易中，确保所有权的明确性、所有制的修改以及幂等性。为独立调用和带有`toModelOutput`的MCP调用，选择公共字段。

### 使用现有的 AI SDK 模型和消息表

当提供方支持结构化输出时，请使用`aiSdkDecisions(model)` from `@agent-inside/core/ai-sdk`。这种模型有助于分类和审核，同时还能提升对话的使用效率。

对于已经拥有聊天记录的应用程序来说，可以按照时间顺序加载授权的行数据。每个请求对应一个适配器。每行数据都包含一个唯一的字符串ID、用户或助手的角色信息，以及文本内容。

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools, storage: { conversations: history.conversations } })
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

请使用输入名称`cursor`来进行自动重启处理。在一个轮次内，重启会替换模型中相同工具和过滤器的先前页面，同时也会替换已保存的对话记录。执行日志仍然会记录每次读取的内容。默认的循环可以读取三页8 KiB的数据，并采用四步来完成处理。而只读的AI SDK目录则可以通过多次读取来完成任务，至少需要一个公开的输出模式，这样就能完成五步处理，足以完成四次读取和一次处理。不过，仍然有一些限制条件。对于较大的比较任务，建议从工具中获取一个压缩后的结果或汇总数据。如果某页缺失了，那么就无法得到完整的结果了。

如果读取结果是较大的 JSON 值，请在定义中设置 `paginate: true`。聊天和 MCP 工具将接受可选的 `cursor`，并返回相同的分页结果。可信的 `catalog.read` 调用仍会验证原始输入并检查授权，返回完整结果。原生游标无需启用此选项。对于自定义读取，请使用来自 `@agent-inside/core/tools` 的 `pageCursor` 作为 `cursor` 字段的模式。自动分页支持带字段级检查的封闭对象模式或移除未知字段的对象模式。对于整对象校验、开放对象或自定义游标，显式使用 `pageToolResult`，防止传输字段被用来满足业务规则。

通过 `guardReads` 添加字段时，需要有一个具有字段级验证的闭合对象。对于整个对象的规则来说，需要明确声明所有字段，只保留与业务相关的字段，并在 `execute` 中授权目标对象。如果某个字段为空，那么只会看到一个空对象以及相关的上下文信息。

### 操作标识与通知

模式转换后，已批准操作的输入仍须为普通 JSON。集合使用数组，日期使用 ISO 字符串。从批准到调度期间，对象键顺序可以变化，但数组顺序必须保持一致。回执只能用一次。绑定操作的可选 `onActionStart` 只用于尽力发送通知，即使抛出异常或返回被拒绝的 Promise，也不会阻止写入。所有准入决策都应放在授权和审批回调中。

## 验证公开结果

为可移植的读取操作设置 `outputSchema`，在分页、记录历史或将结果交给聊天和 MCP 之前验证或转换结果。可使用任何符合 Standard Schema 的验证器，包括异步验证器。验证失败时不返回结果。受信任的 `catalog.read` 会获得验证后未分页的值。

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

服务员可以查询库存，经理还可以预留酒水。聊天和 MCP 共用一个目录，每人只获得其有权执行的操作。[迁移现有的工具吗？](tool-migration.md)

请使用 Core 来定义该操作。对于受保护的目录，请将其下的 `{ tool: operation, permissions: ['inventory.read'] }` 注册到其公共名称下。所有列出的权限都必须是最新的。查询操作可以在无需审批的情况下进行。而写入操作则必须声明 [其审批政策](confirmation.md)。

为工具提供一个可选的选项`title`，供用户选择。在`tool.started`和`tool.completed`上使用`event.title ?? event.name`。当`interrupt.title`出现在审批摘要、更改和警告信息中时，请显示它。在调用和权限管理中，仍然可以使用地图键。MCP客户在`tools/list`中都会获得相同的标题。

对于与受保护的 `stock` 工具的普通对话，将 `auth` 传递给 `createAgent`，将可信的 `principal` 传递给 `run`。请参阅 [应用内对话](../../sdk/typescript/auth/README.md#in-app-conversations)。当屏幕需要自定义的请求格式、类型化的回复或每次请求的授权时，可以使用可移植的读取方式。服务器在认证完成后会提供可信的商店信息。

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, draftReply, definePermissions, tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

const Permission = { InventoryRead: 'inventory.read' } as const;
const { isPermission } = definePermissions(Permission);
type Shop = { name: string; count(item: string): Promise<number> };
const countStock = tool({
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

const { stock } = createToolCatalog({
  stock: { tool: countStock, permissions: [Permission.InventoryRead] },
});

// 在每一轮处理过程中，都应对来自可信请求上下文的访问进行授权处理。
type CurrentAccess = () => Promise<{ shop: Shop; permissions: readonly string[] } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  return createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock: draftReply(stock, { instructions: 'Explain the current stock.' }) },
    request: {
      schema: z.object({ message: z.string().trim().min(1) }),
      async prepare({ message }) {
        const access = await currentAccess();
        if (!access) return new Response('Forbidden', { status: 403 });
        return { message, context: access.shop, permissions: access.permissions.filter(isPermission) };
      },
      reply: (message, details) => ({ message, fields: [], action: null, ...details }),
      guard: {
        fields: { shop: z.string().nullable() },
        check({ shop: requested }, current: Shop) {
          if (requested !== null && requested !== current.name) return 'Select that shop first.';
        },
      },
    },
  });
}
```

共享的`stock`工具仅能返回一些公开的信息，比如`{ stock: 12 }`。建议直接将其注册到MCP或相应的代理程序中。在屏幕上，`draftReply`会将这些信息传递给待审核的草稿，然后由`reply`来格式化被接受的文本。同时，将`includeQuestion: false`设置为从草稿输入中排除最新的问题内容。屏幕保护程序会在读取操作之前运行，如果系统拒绝执行该操作，那么草稿流程就会中断。建议仅在特定于屏幕的操作或结构化处理程序中直接使用`fromEvidence`。此外，证据无法作为工具的结果进行序列化处理。

从 `prepare` 返回与受保护的便携式读取相关的服务器权限。在进行路由处理之前，必须拥有所有被声明的权限。如果省略某些权限，那么只有未被标记的便携式读取才会被允许。如果列表为空，那么所有的便携式读取都会被隐藏。在这种只读路径上，无法执行与便携式相关的操作或提案。

在 `tools` 中注册另一个工具，以继承相同的检查功能。可选的 `guard` 通过为每个工具的 Zod 4 对象添加共享字段，来实现对所有输入的验证，同时检查其作用域。在执行之前，会移除这些共享字段。如果返回了消息或回复，则调用会停止。不过，服务器仍然需要授权所有的操作。在餐厅应用程序中，`policies` 通过 `scoped: false` 来明确排除那些不接受任何分支名称的工具。

这里只允许注册只读服务器工具，且这些工具的输入必须经过验证。其他工具以及SDK相关的审批流程则会被拒绝。字符串会经过`reply`的处理，而结构化的回复和`fromEvidence`的结果则保持不变。如果某个操作没有成功，则需要进行重试。关于HTTP的传递方式，请参考[自定义请求](screen.md#custom-requests)。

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
