---
title: "工具 · Python"
sourceRevision: 020c57ddee0acda307d534937c73b4e7506341882847bcbc497cc4eedabcde14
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

读取操作返回数据。变更操作提出变更方案并等待审批。

| 选项 | 用途 |
| --- | --- |
| `preview` | 向做决定的人展示变更内容。 |
| `preview_in_chat` | 还允许模型请求只读的估价结果。 |
| `reconcile` | 若回复丢失，按操作 ID 查询回执。 |

选择一个预览选项并提供 `reconcile`。参见[变更操作定义](approval.md#define-an-action)和 [Python 参考](../reference/python.md#tool)。
