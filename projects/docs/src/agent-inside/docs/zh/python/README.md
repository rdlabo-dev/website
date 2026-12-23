---
title: "工具 · Python"
sourceRevision: 955b50c93ea26b0a6d84d8bd38fbeeab3176def1da75c8c1a19676cff9efab6d
---

读取工具是可以直接调用的函数。要让其他调用方使用它，请将同一个函数传给[智能体](agent.md)或 [MCP 服务器](mcp.md)。

```sh
python -m pip install agent-inside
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

SDK 会保留 Pydantic 的 `Annotated` 约束、验证器和序列化器。在 Python 中直接调用时，使用参数名并返回已验证的 Python 值。智能体和 MCP 调用方使用模式中的输入别名，并接收序列化后的结果。升级时请检查现有注解，尤其是先前被忽略的验证器或别名。请使用无副作用的验证器和默认值工厂。恢复审批流程时可能会再次验证。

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

变更操作默认请求审批。请向函数或智能体传入已限定范围的 `storage`。仅当应用授权立即执行时，才在可信的宿主代码中设置 `preview=False`。

| 选项 | 用途 |
| --- | --- |
| `id` | 为每个变更操作指定稳定的 ID，例如 `booking.update`。读取操作可省略此项。 |
| `preview` | 向做决定的人展示变更内容。 |

如需估价，请注册返回价格的读取工具。每个智能体或 MCP 服务器都会拒绝重复 ID，包括读取工具的 ID。参阅[变更操作定义](approval.md#define-an-action)和 [Python 参考](../reference/python.md#tool)。

变更操作始终需要使用 await。直接读取保留原函数的同步或异步调用方式。

要允许立即执行，请为仅限关键字传递的参数 `revision` 和 `action_id` 设置默认值，并处理缺少这些参数的情况。

## 请求审批

可以[不用模型提交表单](approval.md#request-approval-from-a-form)，也可以[使用聊天](approval.md#request-approval-from-chat)。两者共用同一套[确认和恢复流程](approval.md#confirm-or-decline)。

预览必须返回非空白的 `summary`、非空白的私有 `revision` 和非空的 `changes` 对象。可选的 `warnings` 是字符串数组。序列化后的预览不得超过 16 KiB。

提交 JSON 参数。验证器可以生成 Pydantic 模型、日期、日期时间和有限小数。请确保验证器具有确定性。审批时，SDK 会根据保存的参数重建值并重新检查方案。

在 `agent_inside.tools` 日志记录器上启用 DEBUG 可跟踪直接调用的读取和变更操作。异步处理程序使用 Python 任务取消机制。

### 版本冲突

如果修订版本已变且没有写入任何内容，请返回 `{"status":"version_conflict"}`。调用者会收到 `{"status":"not_executed"}`。请获取新的预览并再次请求确认。

立即调用不提供获批的修订版本或操作 ID。如需通过持久化存储恢复操作，请使用[线程审批](approval.md)。
