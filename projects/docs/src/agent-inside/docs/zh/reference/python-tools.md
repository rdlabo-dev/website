---
title: "工具 API 参考（Python）"
sourceRevision: 3deb1f6388c55adc9d1e56ab7df70102273f83d92a0a2e5e2f9e06d244250fbe
---

## 工具定义

### 用 `id` 标识工具

例如，`booking.get` 在不同请求中标识同一操作。查询的 ID 可选，请求审批的工具必须有 ID。函数名即模型和 MCP 客户端调用的名称。

### 用文档字符串说明何时调用工具

加入“按 ID”，帮助模型和 MCP 客户端区分查询预订和查找空位。注明价格的货币或单位。

### 用 `enabled` 和 `context` 检查访问权限

执行查询前，SDK 将应用的 `context` 传给 `enabled`。若检查返回 `False`，调用将抛出 `PermissionError`。将 `context` 声明在 `*` 之后，使其与模型参数分离。根据已验证身份的请求确定权限，并在服务内重新检查访问权限。

省略 `enabled` 可默认允许直接调用和聊天。Agent Inside 要求向外部 MCP 客户端公开工具前明确指定访问规则。否则即使只提供读取功能，也无法创建服务器。

| `enabled` | 直接读取 | 聊天 | MCP |
| --- | --- | --- | --- |
| 省略 | 允许 | 可用 | 注册失败 |
| `True` | 允许 | 可用 | 可用 |
| `False` | 拒绝 | 隐藏 | 隐藏 |
| 谓词函数 | 返回真值时允许 | 返回真值时可见 | 返回真值时可见 |

公开数据使用 `enabled=True`。对于私有数据，即使应用隐藏了相应按钮，也应保留权限检查。

### 通过参数注解定义输入

执行函数前，SDK 会按注解类型检查参数。模型看到 `booking_id` 是必填字符串，因此提议调用时能将“B42”放入正确的字段。

### 通过返回值注解定义公开结果

对于读取工具，工具描述包含返回值模式。SDK 会省略 `Any` 等不提供约束或说明的通用模式。看到 `guests` 和 `total` 有助于模型在遇到人数或价格问题时选择此工具。只包含调用方有权查看的字段。

对于操作，模型可见描述和输入架构。SDK 不将返回值架构放入模型请求，而是在函数运行后用它验证结果。

### 在函数体中执行操作

应用中的 `find_booking` 必须在顾客有权访问的预订中查找 ID。同步读取直接返回值。异步读取使用 `await`。

### 函数名、`id` 和 `action_id`

| 标识符 | 示例 | 用途 |
| --- | --- | --- |
| 函数名 | `update_booking` | 模型或 MCP 客户端调用的名称。 |
| `id` | `"booking.update"` | 稳定的工具标识符。变更操作必需，读取可选。 |
| `action_id` | `result.action_id` | 标识一次操作。做出审批决定时使用用户已核对的 ID。 |

继续对话时保持名称和 ID 不变。智能体和 MCP 服务器会拒绝重复的 ID，包括分配给查询的 ID。

## 选项与调用

### `@tool()` 选项与函数注解

| 定义 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | string | 变更操作 | 无 | 注册表内唯一且稳定的标识符。 |
| 文档字符串 | str | 聊天和 MCP | 无 | 说明何时调用工具。 |
| `enabled` | 布尔值或谓词 | MCP | [取决于调用者](#check-access-with-enabled-and-context) | 检查当前调用者的上下文。 |
| 参数注解 | Python 类型 | 输入 | — | 验证参数。为可选参数设置默认值。 |
| 返回值注解 | Python 类型 | 是 | — | 验证公开结果。 |
| `preview` | 函数 | 变更操作 | 无审批步骤 | 计算[提案](../python/approval.md#ask-for-approval-before-running-a-tool)，不写入。 |

将 `id`、`enabled` 和 `preview` 传给装饰器。函数的文档字符串和注解提供描述和模式。使用 `inputs` 检查输入模型。参阅 [Python 参考](../reference/python.md#tool)。

### `preview` 和工具函数的参数

预览接收具名输入和 `context`。注入的 `context`、`revision` 和 `action_id` 只能声明为仅限关键字的参数。请同时声明或省略 `revision` 和 `action_id`。已获批的写入会收到两者。通过智能体或 MCP 立即写入时，若已声明则仅收到 `action_id`。直接调用并立即执行时两者都不会收到。仅凭 ID 不能证明已获批准。SDK 在运行时检查必填的审批参数是否阻止立即执行。

### 直接调用选项

通过关键字传入变更操作控制参数。在 `agent_inside.tools` 日志记录器上启用 DEBUG 以跟踪直接读取和变更操作。异步处理程序使用 Python 的任务取消机制。

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `context` | 应用定义 | 需要时 | 无 | 当前权限和服务。 |
| `storage` | [线程存储](../python/storage.md) | 提案、决策和恢复 | 无 | 限定为调用者和对应资源。 |
| `version` | string | 否 | 工具的 `id` | 已保存变更操作的契约版本。 |
| `preview` | Boolean | 否 | `True` | 针对新提案请求审批。 |
| `approval_timeout_ms` | 整数 | 否 | 900000 | 每份提案的有效期，单位为毫秒，必须为正值。 |
| `action_id` | string | 决定 | — | 标识待审批提案。 |
| `action` | string | 决策 | — | `approve` 或 `reject`。 |

### 直接调用的参数与返回值

始终等待操作完成。类型检查器会验证存储和审批选项，并从 `preview` 推断返回类型。SDK 在运行时检查业务输入和必需的上下文。保存提案、审批和恢复时请使用当前已认证的 `context` 及相同范围的 `storage`。

#### 查询预订

`get_booking("B42", context=context, storage=storage)` 返回已验证的预订。读取操作接受已声明的 `context` 并保持原有的同步或异步调用方式。直接读取时，除非函数将 `storage` 声明为输入，否则会忽略此可选参数。省略未使用的 `storage` 可让类型检查器检查原参数和必填的 `context`。Python 的 `ParamSpec` 无法为任意签名添加仅限关键字的参数。即使额外传入 `storage=`，SDK 仍会在运行时验证输入并要求提供声明为必填的 `context`。

#### 请求审批

`await update_booking(4, context=context, storage=storage)` 返回 [Result](python-agent.md#result)。状态为 `pending` 时显示提案。提交 JSON 参数。验证器可以生成 Pydantic 模型、日期、日期时间和有限小数。

#### 批准或拒绝

`await update_booking(action_id=action_id, action="approve", context=context, storage=storage)` 返回 [Result](python-agent.md#result)。省略原始参数。使用 `"reject"` 拒绝。新的 `pending` 结果需要再次决定。只有 `executed` 能确认已写入。

#### 恢复

`await update_booking.restore(thread_id, context=context, storage=storage)` 的第一个参数为线程 ID。返回已保存的结果，无当前操作时返回 `None`。

#### 立即执行

`preview` 回调计算提案。仅当应用授权立即执行时，受信任的宿主代码才可以传入 `preview=False` 跳过审批。为 `revision` 和 `action_id` 设置默认值，并处理它们缺失的情况。省略 `version` 和 `approval_timeout_ms`。调用返回已验证的输出。如果处理程序抛出 `VersionConflictError`，请在应用中捕获。使用[带存储的审批](../python/approval.md)支持从持久化数据恢复。

### 模式

对于记录，可以用 [TypedDict](../../test/tools.py) 公开可用时段和价格，同时排除私有备注。

SDK 保留 Pydantic 的 `Annotated` 约束、验证器和序列化器。直接 Python 调用使用参数名并返回已验证的 Python 值。智能体和 MCP 调用者使用模式的输入别名，并接收序列化结果。验证器和默认值工厂不应有副作用，因为 SDK 处理审批时可能重复验证。

每个输入别名使用唯一且非空白的字符串。例如，`quantity: Annotated[int, Field(validation_alias="units")]` 接受 `quantity=2`（在 Python 中）和 `{"units": 2}`（通过 MCP）。审批时会保存原始 JSON，批准提案时再次验证。不支持别名路径和多选别名。

嵌套的 Pydantic 输入模型默认拒绝未知键。例如，拼错用餐人数字段的键名时，系统不会在不提示的情况下使用默认人数。SDK 会遵循嵌套模型上显式指定的 `extra` 设置。输出过滤与此项输入检查相互独立。

在 `OnErrorOmit` 或验证出错时提供默认值的回退机制中，SDK 会保留模型自身的额外字段处理策略。额外的验证错误可能导致列表中的有效预订被移除而不发出提示。替换整个列表时，请避免跳过无效条目。使用 `request_input` 时，MCP 仍会在请求输入前按已公布的模式进行检查，并可能拒绝包含额外字段的请求。

需要精确表示金额时，请向 `Decimal` 参数传入十进制字符串。SDK 会拒绝从 JSON 转换时舍入结果不一致的数值输入，包括 MCP 客户端或自定义模型提供的参数。

调用者的 `context` 应设为仅限关键字传递的参数。SDK 会将其与模型参数分开提供。
