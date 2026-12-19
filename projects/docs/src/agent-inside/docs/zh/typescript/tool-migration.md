---
title: "迁移到统一工具契约"
sourceRevision: 5e701f6555edaecda054be642ad9bd5886a3387c9a35fee3ade20b8c5fda518e
---

如果仍有 0.1.0 版的对话或待审批操作，请在部署新工具前先查看[升级顺序](#upgrade-order-from-010)。

## 从 0.2.0 升级

同时升级 Agent Inside 软件包，并使用 Node.js 22 或更高版本。更新 [导入 Core](#core-imports)，如果使用了 [NestJS 模块](#nestjs)，也请替换它。

所有模型连接都使用根入口的 `createAgent`。如果之前从 `@agent-inside/core/ai-sdk` 导入该函数，现在只从该入口导入连接，并传入 `model: aiSdk(languageModel)`。用 `createAgent({ model, tools })` 替换 `createAgentHandler` 和 `createStructuredAgent`。结果类型使用 `typeof agent`。用 `agent.run(question, { signal })` 替换 `assistant.ask(question, signal)`。

从`@agent-inside/core`中导入`ToolKind`和`tool`。用`ToolKind.Read`、`ToolKind.Action`和`ToolKind.Proposal`替换TypeScript中的文字`'read'`、`'action'`和`'proposal'`。序列化后的数值保持不变。

移除 `handleAgent` 及其回调函数。在经过身份验证的 HTTP 路由中，对于 JSON 返回 `(await agent.run(request, options)).toResponse()`，对于 SSE 返回 `agent.runStreamed(request, options).toResponse()`。请保持权限、上下文以及线程所有权这些参数由服务器来负责处理。关于会话更新和错误处理方面，请参考 [HTTP](http.md)。

Core 应用 [模型审核](api.md#model-review)，并保持所需的人工审批机制。检查嵌套工具输入是否存在 Zod 之前已丢弃的额外键。明确声明已接受的字段，并在上下文中保留应用所有的宿主标识符。

## 相较于 0.1.0 的不兼容变更

聊天、带类型的回复和 MCP 现在共用同一份[工具契约](../tool-contract.md)。请保留现有审批策略。如果从带预览的操作中移除 `approval`，聊天中就能查看预览，执行时则必须审批。更改前请逐一核对要显示的字段。

对于直接注册，请将`createAgent({ provider, tools })`替换为`createAgent({ model: provider, tools })`。现有的提供程序实例可以继续被使用。

请一起升级那些受影响的软件包和应用程序代码。不存在淘汰期的安排，也没有兼容性适配器或中间版本的发布。

**部署前**，请清点待审批的请求和未完成的操作。旧版确认机制只保存摘要和修订版本，无法确定用户审核过哪些变更或警告。请先完成[切换步骤](#cut-over-persisted-operations)，再接受新任务。

## 导入 Core

从 `@agent-inside/core` 导入 `tool`、`ToolKind` 和共享类型。将 `bindTools` 保留在 `@agent-inside/core/tools` 中。从根目录导入 `createAgent` 以及共享的预算、活动、线程和使用类型。当提供商省略令牌数量时，处理 `null`。

将 `scopeGrant` 从 `@agent-inside/core/access` 移动到 `@agent-inside/core`。同时升级 Auth 和 Core。Auth 使用相同的 Rust 范围检查。

根目录也导出`readAgentRequest`、`AgentErrorCode`、`agentError`和`errorMessage`。从`/http`和`/errors`中移除导入项。

实验性的入口点以及 `/presentation` 已经被移除。请使用 `defineProvider` 与 `createAgent({ model })` 来建立自定义的连接。从 `/provider` 中导入 `DecisionProvider` 和 `StructuredTransport`。使用 [有组织的回复](structured.md) 来向自己的渲染器提供数据。低级别的会话控制以及 A2UI 目录目前没有公开的替代方案。

## NestJS

在升级Core时，请卸载`@agent-inside/nestjs`。将`AgentInsideModule.forRoot(services)`替换为NestJS提供程序，并使用`{ provide: INVENTORY_AGENT, useValue: services }`进行替换。对于`forRootAsync`，请保持模块中的`providers`数组中的现有工厂和依赖项不变。

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

请使用 `Symbol('INVENTORY_AGENT')` 来定义 `INVENTORY_AGENT`，并在控制器中使用 `@Inject(INVENTORY_AGENT)`。如果你使用了 `@InjectAgent()` 或 `@InjectMcpServer()`，那么就需要注入 services 对象，并使用其 `agent` 或 `mcp` 属性。每个命名的注册项都应该使用不同的令牌。请参阅 [库存模块](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) 和 [控制器](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts) 中的说明。

## 从 0.1.0 升级的顺序

1. 即使所有操作都没有标题，也请**先升级 Core 客户端和事件解码器，再启用新的审批流程**。0.1.0 客户端仅保留摘要、中断 ID 和过期时间，会在没有提示的情况下丢弃 `changes`、`warnings` 和 `title`。请用费用变更和警告测试审批界面。必须先显示这两项信息，再启用决策按钮。若有 `title`，请显示它。调用和权限检查仍使用工具名称。在旧客户端能显示所有重要影响前，请让它们继续使用原路由，或者禁用其审批功能。
2. 先升级存储读取端，再升级写入端。读取端必须能识别 `previewJson` 中的完整预览，以及待处理和已认领操作的预算作用域。更改工具前请遵循[切换步骤](#cut-over-persisted-operations)。
3. 同时升级各 npm 包。Auth 现在需要版本匹配的 Core。OpenTelemetry 保留原有 API。请检查自定义的认证存储和委托代码。保留资源限制，结合当前成员资格验证这些限制，拒绝无法执行的授权。用户同意流程和 OAuth 的升级步骤请参见 [Auth](../../sdk/typescript/auth/README.md)。
4. 确认每个 MCP 键都符合 `^[A-Za-z0-9._-]{1,128}$`。名称区分大小写。请同步修改客户端调用、工具注解和允许列表中的无效键。仍在处理旧操作的工作进程应保留旧名称。在不同请求间复用 MCP 服务器。检查默认每秒 100 次的调用上限及[传输协议行为](../../sdk/typescript/mcp/README.md#wire-behavior)。
5. 核实路由数据可以发送到哪里。将模型层级和审核路由配置在[连接](providers/chat-completions.md#migrating-independent-reviewers)上。

## 替换旧 API

| 旧 API 或用法 | 迁移 |
| --- | --- |
| AI SDK `tool()`、`@agent-inside/core/ai-sdk`的`tool()`、原始SDK工具和`fromAiSdkTool()` | 使用 `tool` 从 `@agent-inside/core` 重新定义处理程序。不要将 SDK 对象散布到定义中。 |
| 手写`ReadTool`对象传递给直接模型 | 从 `@agent-inside/core` 注册 `tool({ kind: ToolKind.Read, description, inputSchema, execute })`。使用映射键来指定名称。将验证移动到 `inputSchema`。处理器直接接收解析后的参数。 |
| `defineTool()`, `defineTerminalTool()` | 将 Core 工具的命名映射传递给 `createAgent`。将名称移动到映射键上。保留宿主中的演示和结构化回复控制。 |
| `approvedAction(...).approve` | 将辅助程序扩展为 Core 操作。该辅助程序消耗一个可信的单次使用宿主回执。其低级方法现在名为 `consume`。 |
| 隐式类型或无处理程序的写入 | 使用 `@agent-inside/core` 中的 `ToolKind.Read`、`ToolKind.Action` 或 `ToolKind.Proposal`。提案没有处理器，并且永远不会执行。 |
| `ServerTool`、SDK `ToolExecutionOptions` | 推断注册的工具类型。读取、政策和预览使用 `ToolContext<Services>`，写入使用 `ActionContext<Services>`。 |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | 使用 `options.context`，转发 `options.abortSignal`，跟踪 `options.toolCallId`。使用 `runStreamed()` 处理阶段和工具事件。只有自定义的 `bindTools()` 调用器才能提供 `options.progress`。 |
| SDK `messages` | 仅通过应用上下文传递操作所需要的可信事实。 |
| `toAiSdkTools()` | 直接将映射交给智能体。对于自定义协议适配器，请使用工具子路径中的 `bindTools`。 |
| `needsApproval`, `approve()`, `Confirmation` | 对于已确认的变更，请实施 `preview` 并返回 `ToolPreview`。在宿主上收集该人的决定。 |
| 工具权限映射 | 在每个工具上定义 `enabled`。从宿主返回可信上下文。 |
| `defineReads()`、`RegisterReads`、`ReadCatalog` | 界面和 MCP 共用同一份读取工具映射。 |

移除 `request`、`prepare`、`replies` 和 `agent.plan()`。在宿主中验证自定义请求体和处理立即响应。使用 [工具目录](tools.md) 进行直接读取。将私有服务作为 `context`，公共转接数据作为 `ephemeral`。使用 [运行输出](structured.md) 进行带类型回复，使用 [界面提案](screen.md)。将 `RequestAgent` 替换为 `typeof agent`。

`createAgent` 只保留 `model` 和 `tools`。即使旧配置键的值为 undefined，也会被拒绝。

| 原选项 | 新位置 |
| --- | --- |
| `auth` | 在服务器上传递 [作用域与上下文](http.md#per-user-tool-permissions)。在 MCP 上保持Bearer 认证。 |
| `storage`, `execution` | 使用 `agent.threads({ conversations, artifacts }, execution)` 返回的句柄。 |
| `budget`, `limits` | 每次调用时都传递 [每个用户的配额](usage.md#per-user-allowances)。将 `storage.usage` 移动到 `budget.store`。 |
| `instructions`, `onEvent` | 在每次调用时都传递它们，包括继续。 |
| `rates`, `modelInputBytes` | 在模型连接中将它们与 `modelHistory` 并排设置。 |
| `maxToolOutputBytes` | 每次运行时设置`limits.maxToolOutputBytes`。 |

切换所有者键之前，先用原有处理程序完成待处理的写入。在新作用域下创建线程。接受新运行前，使用本期已结算的 `usedTokens` 将未命名余额迁移到具有固定名称的账户。带版本的线程从可移植操作推断中断。请移除中断标志。若要保留中间结果，需显式启用检查点。

用具体的 ISO 格式日期替换 `calendar` 和 MCP 的 `timeZone`。在运行指令中提供门店营业日期。升级前，先在旧版中完成待处理的操作，并恢复或丢弃读取检查点。即使更改执行版本，新解码器也会拒绝含 `execution.calendar` 的旧检查点。请提高已存储线程的执行版本。对于新的日期相关运行，按运行 ID 保存原始营业日期和每周的起始日，并在[恢复](./execution.md)时通过 `instructions` 传入。如果无法取得这些信息，请丢弃只读检查点，并向用户确认日期。

将 `models` 和 `reviewer` 移动到连接处。移除 `contextBytes` 和 `recall`。使用应用程序搜索选定的事实。Core 处理审查、历史打包和重试。

取消导入`guardReads`、`draftReply`、`formatReply`、`formatToolError`、`ChatRead`、`DraftRead`和`FormattedRead`，直接通过应用程序读取。

使用 `typeof stock` 进行注册读取，让 `tool()` 推断结果。移除 `screenReply`、`replyTools` 和 `fromEvidence`。从读取中返回公共数据，并在运行时选择回复结构。使用 `RunResult` 用于结果，使用 `agent.startThread()` 用于对话。将 `ScreenReply` 替换为您屏幕结构的推断输出。

调用智能体之前，宿主必须验证调用者身份，并拒绝没有门店访问权限的请求。省略 `context` 不会禁用所有读取工具。请通过 `enabled` 检查工具是否可用，在服务内核实记录访问权限。

即使没有 `outputSchema`，读取结果也能到达模型。仅返回公共证据。检查格式化器之前隐藏的字段，并将私有 UI 数据保留在应用程序中。

如果应用程序依赖共享保护机制、授权目录外的渲染器、每个主题的独立证据或受限的备用来源，请保留之前的版本。迁移过程中不要丢弃这些检查。

通过 `@agent-inside/core/ai-sdk` 保留 AI SDK 模型连接。提供商托管的工具不能要求 SDK 审批。需要由运行时强制检查的操作应使用本地操作。无需安装 `ai` 即可使用 Core 工具定义。

## 每项操作只定义一次

以下的库存服务是绑定到经过身份验证的租户的。其“写入”方法会检查版本号，并将结果以指定的键形式记录下来。

```ts
import {
  ToolKind, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  canRead: boolean; canWrite: boolean;
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  enabled: (ctx: Services) => ctx.canRead,
  description: 'Look up current stock.',
  inputSchema: item,
  outputSchema: z.object({ quantity: z.number().int() }),
  async execute({ sku }, { context }: ToolContext<Services>) {
    const { quantity } = await context.inventory.get(sku);
    return { quantity };
  },
});

const updateStock = tool({
  kind: ToolKind.Action,
  enabled: (ctx: Services) => ctx.canWrite,
  description: 'Set stock for one item.',
  inputSchema: item.extend({ quantity: z.number().int().nonnegative() }),
  outputSchema: z.union([
    z.object({ quantity: z.int().nonnegative() }),
    z.object({ status: z.literal('version_conflict') }),
  ]),
  approval: 'required',
  async preview({ sku, quantity }, { context }: ToolContext<Services>) {
    const current = await context.inventory.get(sku);
    return {
      revision: current.version,
      summary: `Set ${sku} stock from ${current.quantity} to ${quantity}?`,
      changes: { quantity: { before: current.quantity, after: quantity } },
    };
  },
  execute({ sku, quantity }, { context, expectedVersion, idempotencyKey }: ActionContext<Services>) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing write preconditions');
    return context.inventory.updateOnce(sku, quantity, expectedVersion, idempotencyKey);
  },
  toModelOutput: result => 'quantity' in result
    ? { quantity: result.quantity }
    : { status: result.status },
});

export const tools = {
  getStock,
  updateStock,
};
```

仅指定 `preview` 即可让聊天在操作的访问检查下提供预估。显式指定审批策略后，预览仅供该操作使用。若要为其他用户提供独立估价，请注册读取工具。若客户端依赖现有 MCP 名称，请保留这些名称作为映射键。

将 `tools` 直接传递给聊天和 MCP。将目录访问替换为 [请求上下文和所有者作用域](tools.md#share-tools-across-requests)。将目标检查移至服务中，包括预览前和发送时。在 [Auth](../../sdk/typescript/auth/README.md) 中解决委托凭证问题。宿主管理的 MCP 决策使用 [consumeApproval](../../sdk/typescript/mcp/README.md#host-approval)。

请将 `paginate` 保持为读取状态。对于流式传输的结果，最终的值就是结果本身；而空流则会产生 `undefined`。请使用 `outputSchema` 来验证最终读取的值。对于操作方面，可以在输出验证之前使用 `toModelOutput` 来获取公共字段的信息，而 `reply` 则可用于获取公共聊天记录。

## 检查所有旧版审批回调

- 请仔细回顾一下`approve: () => true`的含义。只有在立即执行是安全的，或者有一个可信的层来强制执行该决策的情况下，才应选择`'not_required'`。在授权过程中，应保留拒绝访问的规则。返回`'required'`的请求时，应给予确认，而不是拒绝访问权限。
- 无论是 `'required'`，还是像 `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` 这样的函数，都需要进行预览操作。主机可以通过 `execution.requireApproval` 来加强相关策略的执行力度。对于受该策略约束的所有操作，都需要提供预览信息。
- 如需模型审核拟议变更，请将 `execution.reviewPreview` 设为返回 `'continue'` 或 `'stop'` 的异步回调。该回调只接收显示字段，不含修订版本。若策略要求人工审批，仍须获得批准后才能继续。
- 请确保预览信息不会产生任何副作用。返回的内容最多为16 KiB，其中包含空白的JSON，以及非空白的`revision`和`summary`。此外，还包含了一个`changes`对象，以及可选的字符串`warnings`。每次更改都包含`before`、`after`，或者两者都有。请务必包含相关费用、目标以及其他重要信息。切勿将机密信息展示在显示字段中。
- 请使用`execute`中定义的规范化参数。在写入操作中，必须执行授权操作以及`expectedVersion`。只有当操作成功执行了**没有任何效果**次时，才返回`{ status: 'version_conflict' }`。请保持幂等性键的有效性，并将结果传递给业务服务。仅运行时本身无法确保向另一个系统传递的数据是“一次仅执行一次”的。

## 切换已持久化操作的版本

1. 停止在旧部署上接受新的写入。完成、拒绝或过期那些待确认的写入。在退役旧处理器之前，将已认领或不确定的写入与其原始密钥进行与业务账目的核对。保留回执和不可见存储记录。保留原始主权、租户、预算账户和业务密钥。如果旧有认领密钥与业务密钥不同，请手动核对。
2. 淘汰旧工。请将`execution.version`替换为此不兼容的部署。切勿通过虚构预览或重用其决策来升级待处理记录。若仍保留旧审批记录，在确认未发生写入操作后，请重新发起操作并做出新决策。
3. 配合持久化的 `storage.conversations` 和各工作进程共用的 `withLock` 使用 `agent.threads({ conversations }, { version: 'inventory-v2' })`。将每个请求绑定到可信的租户和用户作用域。恢复时刷新权限和服务。
4. 显示当前摘要、更改、警告和到期时间。仅根据明确的人类决策转发 `{ interruptId, approved }`。更改的预览可能会以新的 ID 和原始到期时间返回另一个中断。再次显示它。模型响应无法批准该操作。
5. 如果调度后断开连接，请将结果视为未知。使用 `reconcile` 核对结果，返回 `'completed'`、`'not_executed'` 或 `'unknown'`。结果不明的操作必须保持锁定。切勿为了补齐回执或修复输出格式而重复写入。

回滚时，将未完成的操作路由到创建它们的运行时。如果相关工作进程不可用，请保留记录并核对业务台账。切勿将查询失败当成新请求。见[持续升级](execution.md#rolling-upgrades)。

请参考[确认与恢复指南](confirmation.md)和[离线审批示例](../../examples/typescript/approval.mjs)，了解完整的请求流程和恢复流程。
