---
title: "工具 API 参考（TypeScript）"
sourceRevision: e9d8b3f95bc52c52957f3a9a4c796d5a5f6634695d58340c40b4914907afb128
---

## `tool()` 的属性

| 属性 | 类型 | 必填 | 默认值 | 用途 |
| --- | --- | --- | --- | --- |
| `id` | string | 定义 `preview` 时 | 无 | 注册表内唯一且稳定的标识符。 |
| `description` | string | 是 | — | 说明何时调用工具。 |
| `enabled` | 布尔值或函数 | MCP | [取决于调用者](#access-control-and-visibility) | 控制访问。函数接收 `context`。 |
| `inputSchema` | 对象模式 | 是 | — | 验证参数。 |
| `outputSchema` | 架构 | 是 | — | 验证结果。 |
| `preview` | 函数 | 审批时 | 无审批步骤 | 计算[提案](../typescript/approval.md#ask-for-approval-before-running-a-tool)，不写入。 |
| `execute` | 函数 | 是 | — | 使用验证后的参数执行操作。 |

返回的函数公开 `id`、`description`、`enabled`、`inputSchema` 和 `outputSchema`。参阅 [TypeScript 签名](@agent-inside.core.md#tool)。

## 访问控制与可见性

| `enabled` | 直接读取 | 聊天 | MCP |
| --- | --- | --- | --- |
| 省略 | 允许 | 可用 | 注册失败 |
| `true` | 允许 | 可用 | 可用 |
| `false` | 拒绝 | 隐藏 | 隐藏 |
| 函数 | 为 true 时允许 | 为 true 时可见 | 为 true 时可见 |

直接调用遭拒时会抛出 `Error: Access denied`，此时 `execute` 尚未执行。即使应用隐藏了相应按钮，也要[在工具中检查权限](../typescript/tools.md#3-control-access-with-enabled)。

[注册多个工具](../typescript/tools.md#use-multiple-tools)时，智能体和 MCP 服务器会推断一个合并所有工具要求的类型。若预订查询需要 `userId` 和 `permission`，场所搜索需要 `venueId`，请同时传入三个属性。可为 `context` 添加 [`ToolServices<typeof tools>`](@agent-inside.core.md#toolservices) 注解。

对于读取工具，工具描述包含输出模式。SDK 会省略 `z.json()` 等不提供约束或说明的通用模式。仅包含调用方有权查看的字段，如本人预订的人数和价格。

对于操作，模型可见描述和输入架构。SDK 会从模型请求中排除 `outputSchema`，在 `execute` 后用它验证结果。

## 注册名、`id` 和 `actionId`

| 标识符 | 示例 | 用途 |
| --- | --- | --- |
| 注册名 | `updateBooking`（在 `tools: { updateBooking }` 中） | 模型或 MCP 客户端调用的名称。 |
| `id` | `'booking.update'` | 跨请求标识工具。定义 `preview` 时必填。 |
| `actionId` | `result.actionId` | 标识一次操作。做出审批决定时使用用户已核对的 ID。 |

继续已保存的对话时保持注册名和工具 ID 不变。智能体和 MCP 服务器会拒绝重复的 ID，包括分配给查询的 ID。

## `preview` 和 `execute` 的参数

两个处理程序的第一个参数均为已验证的输入，第二个参数为包含以下属性的对象。两者都可返回 Promise。

| 属性 | 类型 | 可用条件 |
| --- | --- | --- |
| `context` | 应用定义 | 应用为本次调用提供的值。 |
| `signal` | AbortSignal | 查询、预览及立即写入时可用则提供。 |
| `revision` | string | 仅限已批准的写入。标识已审核的条件。 |
| `actionId` | string | 适用于已获批的写入及通过智能体或 MCP 执行的即时写入。用于查询回执。仅凭 ID 不能证明已获批准。 |

已批准的写入一旦启动，SDK 会继续执行直至记录结果，即使调用者断开连接也如此。

## 直接调用的属性

| 属性 | 类型 | 必填 | 默认值 | 用途 |
| --- | --- | --- | --- | --- |
| `context` | 应用定义 | 需要时 | 无 | 当前权限和服务。 |
| `storage` | [ThreadStorage](../typescript/storage.md) | 提案、决定和恢复 | 无 | 为已授权的调用者保留提案和回执。 |
| `version` | string | 否 | 工具的 `id` | 提案、决定和恢复使用同一个契约版本。 |
| `preview` | Boolean | 否 | `true` | 请求审批新变更。 |
| `approvalTimeoutMs` | 整数 | 否 | 900000 | 每份提案的有效期，单位为毫秒，必须为正值。 |
| `actionId` | string | 决定 | — | 标识所显示的提案。 |
| `action` | string | 决定 | — | 传入 `approve` 或 `reject`。 |
| `logger` | [日志记录器](logging.md) | 否 | 无 | 观察当前调用。 |
| `signal` | AbortSignal | 否 | 无 | 提交前请求取消。恢复时省略。 |

## 直接调用的参数与返回值

每次调用都返回 Promise。下列示例假设应用提供当前的 `context`，对于已保存的变更操作，还提供同一作用域的 `storage`。

### 查询预订

`getBooking({ bookingId: 'B42' }, { context, storage })` 返回已验证的输出。可传入 `logger`、`signal` 和 `storage`。直接读取不会访问存储。

### 请求审批

`updateBooking({ guests: 4 }, { context, storage })` 返回 [Result](typescript-agent.md#result)。状态为 `pending` 时显示提案。提交 JSON 参数。SDK 保存原始输入并在批准时再次验证。

预览变更中的数字必须有限。SDK 会在保存提案前拒绝 `NaN` 和无穷大的金额。

直接提出变更时，TypeScript 从 `preview` 推断 JSON 字段。例如，若返回的 `changes: { seats }` 中 `seats` 为数字，检查 `result.status === 'pending'` 后即可使用 `result.changes.seats.toFixed()`。直接审批需要重新决定时会重新运行当前预览，因此类型相同。使用恢复或聊天返回的变更前，请检查其结构。

### 批准或拒绝

`updateBooking({ actionId, action: 'approve', context, storage })` 返回 [Result](typescript-agent.md#result)。仅传入一个对象，省略原始参数。若顾客拒绝，使用 `'reject'`。新的 `pending` 结果需要再次决定。只有 `executed` 能确认已写入。

### 恢复

`updateBooking.restore(threadId, { context, storage })` 接受线程 ID（字符串）作为第一个参数。返回已保存的结果，线程无当前操作时返回 `null`。

### 立即执行

工具定义中的 `preview` 函数用于生成提案。调用时传入 `preview: false` 会跳过此步骤。只有在应用授权立即执行时，可信的宿主代码才能设置此选项。直接调用并立即执行时不会收到 SDK 操作 ID。请使用应用的请求 ID 防止重复写入。

例如，`updateBooking({ guests: 4 }, { context, storage, preview: false })` 要求处理程序允许在没有修订版本或变更操作 ID 的情况下写入。[审批示例](../typescript/approval.md#ask-for-approval-before-running-a-tool)特意拒绝此类调用。省略 `version` 和 `approvalTimeoutMs`。调用返回已验证的输出。若处理程序抛出 `VersionConflictError`，请在应用中捕获。需要从持久化数据恢复时，使用[带存储的审批](../typescript/approval.md)。

## 模式

直接读取支持 [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema)，包括异步验证器。对于聊天、结构化输出和 MCP，请选择同时实现 Standard JSON Schema V1 的模式。`agent.handle` 与 `agent.run` 使用相同的工具模式。

- SDK 对模型输入使用 draft-07，对工具结果和 MCP 使用 draft-2020-12。
- Zod 4 Classic 输入对象默认拒绝未知键，嵌套的预订详情和数组中的对象也不例外。如果嵌套数据需要支持扩展字段，请声明 catchall 模式或使用 `z.looseObject`。直接将 Zod 对象作为 `inputSchema` 传入时，顶层参数列表仍会严格拒绝未知键。
- SDK 会保留 `.catch()` 中的原始模式，因为在此处引入验证错误可能会使有效的用餐人数被回退值替换。对于需要由用户决定的字段，请避免使用回退值。
- 如果使用交叉类型、Zod Mini 或其他验证器，请在模式中设置未知键的处理策略。如果管道的输入端接受任意值，请显式检查结果，例如使用 `z.unknown().pipe(z.strictObject({ guests: z.int() }))`。
- 转换应具有确定性，输出应能用模式表示。更新预订的输入可转换为有效的 `Date` 对象或普通 JSON 值。
