---
title: "工具 · Python"
sourceRevision: 1d88648045fa1ec446d5bc159e0b027691b6df47dc27105f440fe6a8b805a0cd
---

读取工具是可以直接调用的函数。要让其他调用方使用它，请将同一个函数传给[智能体](agent.md)或 [MCP 服务器](mcp.md)。

```sh
python -m pip install agent-inside==0.3.0
```

wheel 包支持以下平台上的标准 CPython 3.12 及更高版本：Linux（glibc 2.17 及以上，x86-64 或 arm64）、macOS arm64 和 Windows x86-64。

## 读取

将代码保存为 `lookup.py`，然后运行 `python lookup.py`。无需模型或 API 密钥。

<!-- quickstart -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

times = tables(4)
print(", ".join(times))  # 19:00, 20:00
```

查询四人桌会返回两个时段。对于六人桌，`tables(6)` 只返回 `["20:00"]`。

## @tool()

函数名就是聊天和 MCP 中的工具名。

| 定义 | 用途 |
| --- | --- |
| 文档字符串 | 告诉模型何时使用该工具。 |
| 参数注解 | 验证调用者提供的参数。 |
| 返回类型注解 | 验证公开结果。 |
| 函数体 | 使用已验证的参数调用服务。 |
| `enabled` | 针对每个调用者[控制访问权限](#context-and-permissions)。 |

## 模式

对于记录，可以用 [TypedDict](../../test/tools.py) 公开可用时段和价格，同时排除私有备注。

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

## 变更操作

通过智能体或 MCP 执行变更需要审批。直接将变更操作作为函数调用时，默认会立即执行。

| 选项 | 用途 |
| --- | --- |
| `id` | 为每个变更操作指定稳定的 ID，例如 `booking.update`。读取操作可省略此项。 |
| `preview` | 向做决定的人展示变更内容。 |
| `preview_in_chat` | 还允许模型请求只读的估价结果。 |
| `reconcile` | 若回复丢失，按操作 ID 查询回执。 |

选择一个预览选项。使用智能体或 MCP 时，请提供 `reconcile`。每个智能体或 MCP 服务器都会拒绝重复的 ID，读取操作的 ID 也不例外。参见[变更操作定义](approval.md#define-an-action)和 [Python 参考](../reference/python.md#tool)。

## 在同一端点预览和保存

如果表单有自己的审批流程，请在服务器代码中设置预览模式。将已通过身份验证的预订作为上下文传入。只接受客户端提供的输入和可选的哈希值。

```python
def quote(guests, *, context):
    return context.quote(guests)


@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: int, *, context) -> int:
    return context.save(guests)


async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

1. 省略哈希值即可获得 `{preview, hash}`。显示摘要、变更内容和所有警告。修订版本不对外公开。
2. 确认后，提交相同的输入和哈希值。若匹配，每次调用都会执行一次，直接返回经验证的输出，无需再次生成预览。若不匹配，则返回新预览。预览响应与执行输出应采用不同的数据结构。
3. 写入前，在服务中重新检查访问权限、变更对象和当前条款。哈希值根据工具 ID 和经验证的 JSON 输入计算得出。任何人都可以计算它。它既不能证明用户已同意，也不能证明信息仍是最新的，更无法防止重放。

如果变更处理程序返回 `{"status":"version_conflict"}`，直接调用只会返回 `{"status":"not_executed"}`。请刷新记录并请用户重新做决定。成功结果的模式仅适用于已完成的写入。

在预览模式下，计算哈希值、生成预览和执行操作都使用同一份规范化的 JSON 输入。如果顺序很重要，请使用字符串键和显式数组。两次请求请使用同一个 SDK。

直接调用会检查 `enabled`，并验证输入和执行输出。SDK 不会为直接调用提供托管的修订版本或操作 ID。应用负责审批和处理重复提交。若需借助持久化记录恢复操作，请使用[线程审批](approval.md)。

对于变更操作，请将 `preview` 和 `hash` 留给调用者使用。要同时支持这两种调用方式，请为仅限关键字传递的参数 `revision` 和 `action_id` 设置默认值，并明确处理这两个参数缺失的情况。
