---
title: "工具 · Python"
sourceRevision: 6d55ad99378e014b5e9c90a594c7dad1ca84608f84106eb51c8410dc611bc975
---

可以直接调用读取工具，让[智能体](agent.md)调用，或通过 [MCP](mcp.md) 公开。wheel 包支持以下平台上的标准 CPython 3.12 及更高版本：Linux（glibc 2.17 及以上，x86-64 或 arm64）、macOS arm64 和 Windows x86-64。

```sh
python -m pip install agent-inside==0.3.0
```

## 读取

将代码保存为 `lookup.py`，然后运行 `python lookup.py`。无需模型或凭据。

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

## 上下文与权限

请为 MCP 显式设置 `enabled`。仅对公开数据使用 `enabled=True`。对于私有的 `booking` 工具，请使用 `enabled=lambda ctx: ctx.allowed`，并单独传入已登录调用者的上下文。

```python
booking(context=context)
```

根据经过身份验证的请求构建上下文。将其中的服务客户端限定为只能执行获授权的操作，并在执行时重新检查访问权限。参见[私有预订示例](../../test/tools.py)。

## 模式

参数注解定义输入。仅限关键字传递的 `context` 不会出现在模型参数中。返回类型注解定义公开结果。使用 [TypedDict](../../test/tools.py) 只公开选定字段，排除私密备注。

## 变更操作

变更需要人工审批。若预览仅用于确认，请使用 `preview`。要在聊天中共享只读的估价结果，请使用 `preview_in_chat`。提交时请核对获批的修订版本，并提供 `reconcile`，以便按操作 ID 核实结果不明确的写入。

[审批与恢复](drafts.md) · [Python 参考](../api/python.md#tool)
