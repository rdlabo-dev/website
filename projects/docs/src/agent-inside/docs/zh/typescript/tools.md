---
title: "工具 · TypeScript"
sourceRevision: d07152508b35ef7f9a7de5da089355b3d9b57dff02d2deba056571c28873f1d6
---

## tool()

`tools: { tables }` 中的键就是聊天和 MCP 中的工具名。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | string | 变更操作 | 无 | 注册表内唯一且稳定的标识符。 |
| `enabled` | 布尔值或谓词 | MCP | [取决于调用者](#context-and-permissions) | 检查当前调用者的上下文。 |
| `preview` | 函数 | 变更操作 | 只读 | 在不写入的情况下计算[方案](approval.md#define-an-action)。 |
| `description` | string | 是 | — | 说明何时调用工具。 |
| `inputSchema` | 对象模式 | 是 | — | 验证参数。 |
| `outputSchema` | 模式 | 是 | — | 验证公开结果。 |
| `execute` | 函数 | 是 | — | 使用验证后的参数执行操作。 |

两个处理程序均接收已验证的输入和 `{ context, signal }`，并可返回 Promise。获批的写入还会收到 `actionId` 和 `revision`。可调用函数公开 `id`、`description`、`enabled`、`inputSchema` 和 `outputSchema`。

## 模式

直接读取支持 [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema)，包括异步验证器。对于聊天、结构化输出和 MCP，请选择同时实现 Standard JSON Schema V1 的模式。`agent.handle` 与 `agent.run` 使用相同的工具模式。

- 模型输入采用 draft-07。工具结果和 MCP 采用 draft-2020-12。
- Zod 对象保留严格的键检查。使用其他验证器时，可按需配置为拒绝额外字段。
- 请确保转换结果具有确定性且能用模式表示。审批时会再次验证原始输入。

## 上下文与权限

| `enabled` | 直接读取 | 聊天 | MCP |
| --- | --- | --- | --- |
| 省略 | 允许 | 可用 | 注册失败 |
| `true` | 允许 | 可用 | 可用 |
| `false` | 拒绝 | 隐藏 | 隐藏 |
| 谓词函数 | 返回真值时允许 | 返回真值时可见 | 返回真值时可见 |

对于公开数据，请使用 `true`。对于私有预订，请根据已登录的客人构建 [`context`](../guides/context.md)，并在服务中重新检查访问权限。

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

直接调用只需要对应工具的上下文。注册多个工具时，`createAgent` 和 [`createMcpServer`](mcp.md#share-permissions-across-callers) 会推断满足所有工具要求的统一上下文。例如，如果 `booking` 需要 `allowed` 和 `time`，另一个工具需要 `venueId`，就要为已登录的客人提供这三个字段。TypeScript 会检查是否缺少字段。需要为组合类型命名时，请使用 [`ToolServices<typeof tools>`](../reference/@agent-inside.core.md#toolservices)。

## 直接调用

读取工具接收 `context`、`logger` 和 `signal`。其余选项适用于变更操作。

先传入输入，再传入选项。读取返回包含已验证输出的 Promise。提交决定时，省略原始参数。恢复时，将线程 ID 传给变更操作的 `restore` 方法。请求审批的调用返回 [Result](agent.md#result)。恢复也可能返回 `null`。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `context` | 应用定义 | 需要时 | 无 | 当前权限和服务。 |
| `storage` | [线程存储](approval.md#thread-storage) | 提案、决策和恢复 | 无 | 限定为调用者和对应资源。 |
| `version` | string | 否 | 工具的 `id` | 已保存变更操作的契约版本。 |
| `preview` | Boolean | 否 | `true` | 针对新提案请求审批。 |
| `approvalTimeoutMs` | 整数 | 否 | 900000 | 每份方案的有效期，以毫秒计，必须为正数。 |
| `actionId` | string | 决策 | — | 标识待审批方案。 |
| `action` | string | 决策 | — | `approve` 或 `reject`。 |
| `threadId` | string | 恢复 | — | 要重新打开的线程。 |
| `logger` | [日志记录器](../guides/context.md#observing-calls) | 否 | 无 | 观察直接调用。 |
| `signal` | AbortSignal | 否 | 无 | 在提交前取消调用。恢复时省略。 |

## 变更操作

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview: false`。

如需估价，请注册返回价格的读取工具。每个智能体或 MCP 服务器都会拒绝重复 ID，包括读取工具的 ID。参阅[变更操作定义](approval.md#define-an-action)和 [TypeScript 参考](../reference/@agent-inside.core.md#tool)。

## 请求审批

可以[不用模型提交表单](approval.md#request-approval-from-a-form)，也可以[使用聊天](approval.md#request-approval-from-chat)。两者共用同一套[确认和恢复流程](approval.md#confirm-or-decline)。

提交 JSON 参数。模式转换可以返回有效的 `Date` 或普通 JSON 值。SDK 保存原始输入，并在审批时重新验证。请确保转换具有确定性，将所有重要条款与修订版本绑定。

如果调用者提供了信号，读取和预览就会收到该信号。一旦获批的写入开始，即使调用者断开连接，SDK 也会完成结果记录。

### 版本冲突

如果修订版本已变且没有写入任何内容，请返回 `{"status":"version_conflict"}`。调用者会收到 `{"status":"not_executed"}`。请获取新的预览并再次请求确认。

立即调用返回已验证的输出或 `{"status":"not_executed"}`。请省略版本和超时时间。此类调用不提供获批的修订版本或操作 ID。如需通过持久化存储恢复操作，请使用[线程审批](approval.md)。
