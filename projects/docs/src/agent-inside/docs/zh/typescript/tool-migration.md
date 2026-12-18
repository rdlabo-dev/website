---
title: "迁移到统一工具契约"
sourceRevision: 74ab4e3158db314f7ec19da957c3686bf4ff5ee9ef79e05412c524d809f8f865
---

如果仍有 0.1.0 版的对话或待审批操作，请在部署新工具前先查看[升级顺序](#upgrade-order-from-010)。

## 从 0.2.0 升级

同时升级 Agent Inside 软件包，并使用 Node.js 22 或更高版本。更新 [导入 Core](#core-imports)，如果使用了 [NestJS 模块](#nestjs)，也请替换它。

所有模型连接都使用根模块的 `createAgent`。如果之前从 `@agent-inside/core/ai-sdk` 导入它，现在只从该模块获取连接，并传入 `model: aiSdk(languageModel)`。将 `createAgentHandler` 替换为 [request 选项](screen.md)，将 `/structured` 中的 `createStructuredAgent({ provider, models, tools })` 替换为 `createAgent({ model: provider, models, tools, replies: {} })`。将[回复设置](structured.md)移到 `replies`，用 `typeof agent` 替换 `StructuredAgent`。在配置了 `replies` 的智能体上，将 `assistant.ask(question, signal)` 替换为 `agent.run(question, { signal })`。

从`@agent-inside/core`中导入`ToolKind`和`tool`。用`ToolKind.Read`、`ToolKind.Action`和`ToolKind.Proposal`替换TypeScript中的文字`'read'`、`'action'`和`'proposal'`。序列化后的数值保持不变。

移除 `handleAgent` 及其回调函数。在经过身份验证的 HTTP 路由中，对于 JSON 返回 `(await agent.run(request, options)).toResponse()`，对于 SSE 返回 `agent.runStreamed(request, options).toResponse()`。请保持权限、上下文以及线程所有权这些参数由服务器来负责处理。关于会话更新和错误处理方面，请参考 [HTTP](http.md)。

默认设置中的[模型审核](api.md#model-review)仍然保持为`all`状态。选择`writes`或`off`时，需要获得人工批准。请检查嵌套工具输入中是否有被Zod之前排除掉的额外键。明确声明那些被接受的字段，并确保在上下文中保留应用程序拥有的标识符。

## 相较于 0.1.0 的不兼容变更

聊天、结构化计划以及MCP现在共享同一个[工具合同](../tool-contract.md)。请为每个操作选择明确的审批策略。

对于直接注册，请将`createAgent({ provider, tools })`替换为`createAgent({ model: provider, tools })`。现有的提供程序实例可以继续被使用。

请一起升级那些受影响的软件包和应用程序代码。不存在淘汰期的安排，也没有兼容性适配器或中间版本的发布。

**在部署之前**：库存项目需要审批，且有一些事务尚未处理。传统的确认方式只是存储了摘要和版本信息，无法明确知道哪些更改或警告已经得到了审核。在开始处理新任务之前，请遵循[过渡步骤](#cut-over-persisted-operations)中的步骤。

## 导入 Core

从 `@agent-inside/core` 导入 `tool`、`ToolKind`、`createToolCatalog`、权限和共享类型。`bindTools`、`guardReads` 和 `previewOf` 保留在 `@agent-inside/core/tools` 中。从根入口导入 `createAgent` 以及共用的预算、事件、线程和使用量类型。当提供商不返回 token 数量时，请处理 `null`。

将 `scopeGrant` 从 `@agent-inside/core/access` 移动到 `@agent-inside/core`。同时升级 Auth 以及 Core。Auth 使用相同的 Rust 权限检查机制。

该根元素还导出了`readAgentRequest`、`immediateReply`、`ImmediateReply`、`AgentErrorCode`、`agentError`和`errorMessage`。请移除`/http`和`/errors`中的导入语句。

实验性的入口点以及 `/presentation` 已经被移除。请使用 `defineProvider` 与 `createAgent({ model })` 来建立自定义的连接。从 `/provider` 中导入 `DecisionProvider` 和 `StructuredTransport`。使用 [有组织的回复](structured.md) 来向自己的渲染器提供数据。低级别的会话控制以及 A2UI 目录目前没有公开的替代方案。

## NestJS

在升级Core时，请卸载`@agent-inside/nestjs`。将`AgentInsideModule.forRoot(services)`替换为NestJS提供程序，并使用`{ provide: INVENTORY_AGENT, useValue: services }`进行替换。对于`forRootAsync`，请保持模块中的`providers`数组中的现有工厂和依赖项不变。

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

请使用 `Symbol('INVENTORY_AGENT')` 来定义 `INVENTORY_AGENT`，并在控制器中使用 `@Inject(INVENTORY_AGENT)`。如果你使用了 `@InjectAgent()` 或 `@InjectMcpServer()`，那么就需要注入 services 对象，并使用其 `agent` 或 `mcp` 属性。每个命名的注册项都应该使用不同的令牌。请参阅 [库存模块](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) 和 [控制器](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts) 中的说明。

## 从 0.1.0 升级的顺序

1. 即使操作没有标题，也要**在启用新的审批流程之前**升级 Core 客户端和事件解码器。0.1.0 客户端只保留摘要、中断 ID 和到期时间，静默丢弃 `changes`、`warnings` 和 `title`。用费用变化和警告信息验证审批界面，确保两者均已显示后再启用决策按钮。有 `title` 时应将其显示出来，调用和权限检查仍使用工具名称。旧客户端在能展示所有重要影响之前应继续使用旧路由或停用审批。
2. 在引入新的写入器之前，需要先更新存储读取器。这些读取器必须能够理解`previewVersion: 1`，以及待处理操作和认领记录的预算范围。在更换工具之前，请遵循[切换过程](#cut-over-persisted-operations)中的步骤。
3. 请一起升级那些npm包。现在，Auth需要与之匹配的Core peer。而OpenTelemetry则保留其现有的API。请检查所有的自定义认证存储和委托代码。请保留资源限制，并根据当前的会员资格来验证这些限制，同时拒绝那些无法执行的授权请求。有关同意和升级的详细信息，请参考[认证](../../sdk/typescript/auth/README.md)和OAuth。
4. 请检查每一个编号为MCP的键，确保其值与`^[A-Za-z0-9._-]{1,128}$`相符。名称区分大小写。在客户端调用、工具注释以及允许列表中，对无效的键进行重命名。在限制条件中，需要包含`preview_`中的八个字符。对于仍在处理旧操作的 worker 来说，可以继续使用旧的名称。在多个请求中重复使用MCP服务器。同时，请参考每秒100次调用的默认限制以及[wires的行为/表现](../../sdk/typescript/mcp/README.md#wire-behavior)的相关规定。
5. 请确认路由数据会被存储到哪个位置。现在，审核工作由独立的审核人员负责。分类方式则采用主要的连接方式来进行处理。如果之前有包装器对分类进行了处理，那么可以将明确的分类信息移动到`defineProvider({ ...options, decide })`中。请参阅[审核员路由设置](providers/chat-completions.md#migrating-independent-reviewers)中的说明。

## 替换旧 API

| 之前的内容：API或相关模式 | 迁移 |
| --- | --- |
| AI SDK `tool()`，`@agent-inside/core/ai-sdk`的`tool()`，原始的SDK工具和`fromAiSdkTool()` | 请再次使用 `tool` 来定义处理程序，该处理程序来自 `@agent-inside/core`。请不要将 SDK 对象分散到定义中。 |
| `defineTool()`, `defineTerminalTool()` | 请将包含Core种工具信息的地图传递给`createAgent`。请将工具的名称放在地图的对应位置上。请保持回复的简洁明了，同时确保回复结构清晰。 |
| `approvedAction(...).approve` | 将该辅助工具设置为Core类型的操作。该辅助工具会消耗一个可信的、一次性使用的主机收据。它的低级方法现在被命名为`consume`。 |
| 隐式写入方式，无需指定处理程序 | 使用 `@agent-inside/core` 中的 `ToolKind.Read`、`ToolKind.Action` 或 `ToolKind.Proposal`。提案没有处理程序，也不会被执行。 |
| `ServerTool`, SDK `ToolExecutionOptions` | 推断已注册工具的类型。读取、策略和预览使用 `ToolContext<Services>`，写入使用 `ActionContext<Services>`。 |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | 使用`options.context`和`await options.progress?.(stage, detail)`。转发`options.abortSignal`的内容。使用`options.toolCallId`来进行追踪操作。 |
| SDK `messages` | 只将操作所需的可靠信息通过应用程序上下文传递出去。 |
| `toAiSdkTools()` | 请将地图直接交给代理。如果需要使用自定义的协议适配器，可以使用工具子路径中的`bindTools`。 |
| `needsApproval`, `approve()`, `Confirmation` | 请选择明确的`approval`策略，并实施`preview`，最终返回`ToolPreview`。请记录下该人的决策结果。 |
| `definePermissions(...).tool()`、`PermissionedTool`、`RegisterTool`，目录编号为`register`的回调函数 | 请使用`createToolCatalog(entries)`。将`definePermissions`保留下来，用于验证权限名称。对于与所有者相关的API，则可以使用`ToolRegistration`来推断目录类型，或者使用`ScopedCatalog`来进行处理。 |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | 共享一份地图数据。使用 `guardReads` 来进行共享的输入检查。将 `formatReply`、`draftReply`、`policies` 和 `formatToolError` 显示在屏幕上。 |

通过 `@agent-inside/core/ai-sdk` 保留 AI SDK 模型连接。提供商托管的工具不能要求 SDK 审批。需要由运行时强制检查的操作应使用本地操作。无需安装 `ai` 即可使用 Core 工具定义。

## 每项操作只定义一次

以下的库存服务是绑定到经过身份验证的租户的。其“写入”方法会检查版本号，并将结果以指定的键形式记录下来。

```ts
import {
  ToolKind, createToolCatalog, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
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

export const tools = createToolCatalog({
  getStock: { tool: getStock, permissions: ['inventory:read'] },
  updateStock: {
    tool: updateStock,
    permissions: ['inventory:read', 'inventory:write'],
    preview: { permissions: ['inventory:read'] },
  },
});
```

只有當不需要对目录进行权限管理时，才直接使用`{ getStock, updateStock }`。每个目录条目都需要有一个有效的权限列表。所有列出的权限都必须被授予。请使用[代理认证](../../sdk/typescript/auth/README.md)或[MCP 身份验证](../../sdk/typescript/mcp/README.md)来操作受保护的地图。每次调用时，都需要检查目标设备的所有权情况。

对于由所有者自行管理的目录，请使用`createToolCatalog(entries, { visible, authorize })`。更新后的回调信息应包含`rule.permissions`。保留`.access()`、`.tools`和`.read(originalRead, input, services)`。由特定主机管理的接收结果无法满足该操作本身的`'required'`政策。独立调用以及MCP调用无法恢复被中断的代理进程。请将这些决策通过经过身份验证的代理来处理。对于由主机管理的MCP决策，请在经过身份验证的请求中提供`consumeApproval`。请参阅[宿主审批](../../sdk/typescript/mcp/README.md#host-approval)。

### 选择谁可以模拟变更

这个示例通过 `preview_updateStock` 与库存读取器共享预测信息。如果某些用户无法看到完整的显示内容，那么需要取消对 `preview` 的授权。不过，仍需保留该操作的预览功能以供审批使用。同时，应将写入权限分开处理。需要检查两种操作的归属权。当这两种信息都可用时，框架会提供相应的补充描述。在进行更改之前，无需再执行任何额外的操作或调用预览功能。

对于独立使用的场景，或者需要自定义名称的情况，或者需要将数据传递给`catalog.read`的情况，请在注册之前使用`@agent-inside/core/tools`中的`quote: previewOf(updateStock)`。每个操作只能选择一种方式来处理。仅使用预览回调的话，那么预测结果仍然会停留在审批流程中。

请将 `paginate` 保持为读取状态。对于流式传输的结果，最终的值就是结果本身；而空流则会产生 `undefined`。请使用 `outputSchema` 来验证最终读取的值。对于操作方面，可以在输出验证之前使用 `toModelOutput` 来获取公共字段的信息，而 `reply` 则可用于获取公共聊天记录。

## 检查所有旧版审批回调

- 请仔细回顾一下`approve: () => true`的含义。只有在立即执行是安全的，或者有一个可信的层来强制执行该决策的情况下，才应选择`'not_required'`。在授权过程中，应保留拒绝访问的规则。返回`'required'`的请求时，应给予确认，而不是拒绝访问权限。
- 无论是 `'required'`，还是像 `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` 这样的函数，都需要进行预览操作。主机可以通过 `execution.requireApproval` 来加强相关策略的执行力度。对于受该策略约束的所有操作，都需要提供预览信息。
- 如需模型审核拟议变更，请将 `execution.reviewPreview` 设为返回 `'continue'` 或 `'stop'` 的异步回调。该回调只接收显示字段，不含修订版本。若策略要求人工审批，仍须获得批准后才能继续。
- 请确保预览信息不会产生任何副作用。返回的内容最多为16 KiB，其中包含空白的JSON，以及非空白的`revision`和`summary`。此外，还包含了一个`changes`对象，以及可选的字符串`warnings`。每次更改都包含`before`、`after`，或者两者都有。请务必包含相关费用、目标以及其他重要信息。切勿将机密信息展示在显示字段中。
- 请使用`execute`中定义的规范化参数。在写入操作中，必须执行授权操作以及`expectedVersion`。只有当操作成功执行了**没有任何效果**次时，才返回`{ status: 'version_conflict' }`。请保持幂等性键的有效性，并将结果传递给业务服务。仅运行时本身无法确保向另一个系统传递的数据是“一次仅执行一次”的。

## 切换已持久化操作的版本

1. 停止接受对旧部署的新写入操作。完成这些操作后，可以拒绝或使这些操作失效，等待确认结果。在移除旧的处理器之前，需要将所声称的写入操作与业务账本中的记录进行核对，确保它们与原始密钥一致。同时，保留所有相关的收据和存储记录。保持原始的主体、租户、预算账户以及业务密钥的完整性。如果旧的写入操作所依赖的密钥与业务密钥不一致，则需要手动进行核对。
2. 请淘汰那些不再适用的旧员工。为此，需要将`execution.version`进行更换，以使其与当前的不兼容部署相兼容。切勿通过编造预览版本或重复使用之前的决策来升级那些尚未完成审批的记录。如果仍然有旧的审批记录存在，那么在确认没有发生任何写入操作之后，请重新申请新的操作与决策。
3. 启用 `execution: { interrupts: true, version: 'inventory-v2' }`，使用持久化的 `storage.conversations` 和各个工作进程共享的 `withLock`。将每次请求绑定到已认证的主体或可信的租户及用户作用域。恢复时刷新权限与服务。
4. 显示当前摘要、变更、警告和到期时间。仅在用户明确作出决定后转发 `{ interruptId, approved }`。预览变化时，可能再次返回中断，其 ID 会更新，但到期时间保持不变。请再次向用户展示。模型回复不能批准操作。
5. 在发送后出现断开连接的情况时，应将其视为不确定的结果。请与`reconcile`进行核对，然后返回`'completed'`、`'not_executed'`或`'unknown'`的值。结果不确定时，认领记录应保持阻塞状态。切勿试图通过重复写入来修复缺失的收据或输出格式问题。

回滚时，将未完成的操作路由到创建它们的运行时。如果相关工作进程不可用，请保留记录并核对业务台账。切勿将查询失败当成新请求。见[持续升级](execution.md#rolling-upgrades)。

请参考[确认与恢复指南](confirmation.md)和[离线审批示例](../../examples/typescript/approval.mjs)，了解完整的请求流程和恢复流程。
