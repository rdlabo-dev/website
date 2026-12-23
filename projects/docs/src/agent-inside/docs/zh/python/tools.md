---
title: "工具 · Python"
sourceRevision: a034f02fec19861fbab823b4e8e065b86f87c0b7ebcdb26ce252322d2a7e11da
---

## @tool()

函数名就是聊天和 MCP 中的工具名。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | string | 变更操作 | 无 | 注册表内唯一且稳定的标识符。 |
| `enabled` | 布尔值或谓词 | MCP | [取决于调用者](#context-and-permissions) | 检查当前调用者的上下文。 |
| `preview` | 函数 | 变更操作 | 只读 | 在不写入的情况下计算[方案](approval.md#define-an-action)。 |
| `Docstring` | str | 聊天和 MCP | 无 | 说明何时调用工具。 |
| `Parameter annotations` | Python 类型 | 输入 | — | 验证参数。为可选参数设置默认值。 |
| `Return annotation` | Python 类型 | 是 | — | 验证公开结果。 |

将前三项设置传给装饰器。使用 `inputs` 查看输入模型。预览接收具名输入和 `context`。函数体执行操作。若使用注入的 `context`、`revision` 和 `action_id`，请将它们声明为仅限关键字传递的参数。

## 模式

对于记录，可以用 [TypedDict](../../test/tools.py) 公开可用时段和价格，同时排除私有备注。

SDK 会保留 Pydantic 的 `Annotated` 约束、验证器和序列化器。在 Python 中直接调用时，使用参数名并返回已验证的 Python 值。智能体和 MCP 调用方使用模式中的输入别名，并接收序列化后的结果。升级时请检查现有注解，尤其是先前被忽略的验证器或别名。请使用无副作用的验证器和默认值工厂。恢复审批流程时可能会再次验证。

每个输入别名都应使用唯一的非空白字符串。例如，`quantity: Annotated[int, Field(validation_alias="units")]` 在使用 `quantity=2`（Python）或通过 MCP 传入 `{"units": 2}` 时均有效。审批流程会保存原始 JSON，并在恢复提案时再次验证。不支持别名路径和别名选项。

调用者的 `context` 应设为仅限关键字传递的参数。SDK 会将其与模型参数分开提供。

## 上下文与权限

| `enabled` | 直接读取 | 聊天 | MCP |
| --- | --- | --- | --- |
| 省略 | 允许 | 可用 | 注册失败 |
| `True` | 允许 | 可用 | 可用 |
| `False` | 拒绝 | 隐藏 | 隐藏 |
| 谓词函数 | 返回真值时允许 | 返回真值时可见 | 返回真值时可见 |

对于公开数据，请使用 `True`。对于私有预订，请根据已登录的客人构建 [`context`](../guides/context.md)，并在服务中重新检查访问权限。

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## 直接调用

读取工具在声明后可接收 `context`。其余控制参数适用于变更操作。

传入函数参数，并使用关键字指定以下控制参数。提交决定时，省略原始参数。恢复时，将线程 ID 传给变更操作的 `restore` 方法。请求审批的调用返回 [Result](agent.md#result)。恢复也可能返回 `None`。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `context` | 应用定义 | 需要时 | 无 | 当前权限和服务。 |
| `storage` | [线程存储](approval.md#thread-storage) | 提案、决策和恢复 | 无 | 限定为调用者和对应资源。 |
| `version` | string | 否 | 工具的 `id` | 已保存变更操作的契约版本。 |
| `preview` | Boolean | 否 | `True` | 针对新提案请求审批。 |
| `approval_timeout_ms` | 整数 | 否 | 900000 | 每份方案的有效期，以毫秒计，必须为正数。 |
| `action_id` | string | 决策 | — | 标识待审批方案。 |
| `action` | string | 决策 | — | `approve` 或 `reject`。 |
| `thread_id` | string | 恢复 | — | 要重新打开的线程。 |

## 变更操作

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview=False`。

如需估价，请注册返回价格的读取工具。每个智能体或 MCP 服务器都会拒绝重复 ID，包括读取工具的 ID。参阅[变更操作定义](approval.md#define-an-action)和 [Python 参考](../reference/python.md#tool)。

变更操作始终需要使用 await。直接读取保留原函数的同步或异步调用方式。

要允许立即执行，请为仅限关键字传递的参数 `revision` 和 `action_id` 设置默认值，并处理缺少这些参数的情况。

## 请求审批

可以[不用模型提交表单](approval.md#request-approval-from-a-form)，也可以[使用聊天](approval.md#request-approval-from-chat)。两者共用同一套[确认和恢复流程](approval.md#confirm-or-decline)。

提交 JSON 参数。验证器可以生成 Pydantic 模型、日期、日期时间和有限小数。请确保验证器具有确定性。审批时，SDK 会根据保存的参数重建值并重新检查方案。

在 `agent_inside.tools` 日志记录器上启用 DEBUG 可跟踪直接调用的读取和变更操作。异步处理程序使用 Python 任务取消机制。

### 版本冲突

如果修订版本已变且没有写入任何内容，请返回 `{"status":"version_conflict"}`。调用者会收到 `{"status":"not_executed"}`。请获取新的预览并再次请求确认。

立即调用返回已验证的输出或 `{"status":"not_executed"}`。请省略版本和超时时间。此类调用不提供获批的修订版本或操作 ID。如需通过持久化存储恢复操作，请使用[线程审批](approval.md)。
