---
title: "工具（Python）"
sourceRevision: 673c34ae634c1e549daeaae59c8c13d967a931d6bf1cd5834697127a8e20c09a
---

工具是带有说明和输入输出模式的应用函数。以查询余位的 `tables` 为例。

```python id=tools-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

本指南介绍 `@tool` 装饰器、函数注解以及如何扩展和测试工具。

## 工具的组成

SDK 根据类型注解生成输入和输出模式。参数 `guests` 使用 Pydantic 的 `PositiveInt` 类型，要求值为正整数。

| 定义 | 用途 | `tables` 示例 |
| --- | --- | --- |
| 文档字符串 | 告诉聊天模型和 MCP 客户端工具的用途 | “查询今晚的余位” |
| `enabled` | 用布尔值或函数设置可用性 | `True` 允许任何人查询余位 |
| 参数注解 | 执行前验证参数 | 要求 `guests` 为正整数 |
| 返回类型注解 | 验证返回值 | 应返回时间字符串列表。没有空桌时，空列表 `[]` 有效 |
| 函数体 | 使用已验证的参数执行操作 | 四人返回 `19:00` 和 `20:00`，六人只返回 `20:00` |

## 扩展工具

### 1. 复用现有函数

假设预订应用已在搜索界面使用 `find_tables`。若在工具中重复实现规则，每次营业时间或人数上限变化时都要修改两处。

```python id=tools-find-tables
def find_tables(guests: int) -> list[str]:
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

将 `tables` 的余位查询逻辑替换为对 `find_tables` 的调用。

```diff id=tools-reuse-function
-     if guests > 6:
-         return []
-     return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
+     return find_tables(guests)
```

### 2. 通过 `context` 传入应用数据

“今晚有四人桌吗？”说明了人数。应用决定用户是否有权查询余位。将人数传给 `tables`，另通过 `context` 传入已验证的用户信息。

定义 `Context` 类型表示登录用户的 ID 和权限。为 `context` 显式添加注解，让类型检查器能发现用户 ID 缺失或权限拼写错误。

```python id=tools-context
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")
```

### 3. 用 `enabled` 控制访问

当 `enabled` 设为 `True` 时，即使权限为 `none` 的用户也可以查询余位。请提供一个检查每个用户读取权限的函数。

SDK 将应用的 `context` 传给你作为 `enabled` 提供的函数。

```diff id=tools-restrict-access
- @tool(enabled=True)
+ @tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
  def tables(guests: PositiveInt) -> list[str]:
      """Check table availability tonight"""
      return find_tables(guests)
```

U1 具有 `readonly` 权限，因此检查返回 `True`。工具调用 `find_tables` 并返回四人可用时段。

```python id=tools-call-with-context
times = tables(4, context=context, storage=storage)
print(times)  # ['19:00', '20:00']
```

权限为 `none` 时，检查返回 `False`。直接调用 `tables` 会引发 `PermissionError: Access denied`，此时 `find_tables` 尚未运行。空结果 `[]` 表示查询成功但没有空桌。

## 仅返回公开字段

假设应用需要供应商 ID，而查葡萄酒价格的人只需要酒名和价格。请在应用中保留完整记录，在读取操作内部选出允许公开的字段，再将结果传给聊天或 MCP。验证器可能会接受并保留额外字段。

```python id=tools-public-fields
from typing import TypedDict

class Wine(TypedDict):
    id: int
    name: str
    price: int
    supplier_id: str

def find_wine(id: int) -> Wine:
    return {"id": id, "name": "Riesling", "price": 3200, "supplier_id": "internal"}

class PublicWine(TypedDict):
    name: str
    price: int

@tool(enabled=True)
def wine(id: int) -> PublicWine:
    """Look up a wine and its public price in JPY."""
    record = find_wine(id)
    return {"name": record["name"], "price": record["price"]}

print(wine(1))  # {'name': 'Riesling', 'price': 3200}
```

直接调用工具也只会返回这些字段。需要完整记录时，请在应用中有权限的部分调用原函数。公开架构和描述中不要包含私有名称、示例或默认值。即使自定义了显示文本，MCP 客户端仍能读取结构化结果。

## 测试工具

### 1. 不用模型进行测试

直接调用 `tables` 测试各种人数，无需模型或 API 密钥。

```python id=tools-test-availability
from pydantic import ValidationError

assert tables(4, context=context, storage=storage) == ["19:00", "20:00"]
assert tables(6, context=context, storage=storage) == ["20:00"]
assert tables(7, context=context, storage=storage) == []
try:
    tables(0, context=context, storage=storage)
except ValidationError:
    pass
else:
    raise AssertionError("The tool accepted a party size of zero")
```

七人查询得到空结果，因为没有足够大的桌子。人数为零无效，测试预期会引发异常。

### 2. 测试访问控制

上个测试使用 `readonly` 权限。请分别用完整权限（`readwrite`）和无权限（`none`）测试同一个四人请求。

```python id=tools-test-permissions
editor: Context = Context("U1", "readwrite")
denied: Context = Context("U1", "none")

assert tables(4, context=editor, storage=storage) == ["19:00", "20:00"]
try:
    tables(4, context=denied, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("The tool allowed a lookup without read access")
```

## 使用多个工具

除余位外，还允许用户查询自己的预订。预订查询工具 `get_booking` 使用的 `Context` 类型与 `tables` 相同。

在 `enabled` 中检查读取权限，在函数体中核实预订归属。仅限关键字传递的参数 `context` 携带已验证用户信息，不属于工具输入模式。

```python id=tools-get-booking
from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

在 `tools` 中组合这两个函数。聊天和 MCP 以 `tables` 和 `get_booking` 的名称公开它们。

```python id=tools-collect-tools
tools = [tables, get_booking]
```

将 `tools` 传给 `Agent` 或 `create_mcp_server()` 来注册两个工具。示例假设聊天模型名为 `model`，并有函数 `authenticated_guest` 为已验证请求返回 `Context`。

```python id=tools-register-tools
from agent_inside import Agent
from agent_inside.mcp import create_mcp_server

agent = Agent(model, tools=tools)
app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["booking.example.com"],
)
```

两个工具共用同一个 `Context` 类型，每次请求只需提供一次已验证用户信息。

- 聊天时，将 `context` 和 `storage` 作为关键字参数传给 `agent.run()`。
- 使用 MCP 时，函数 `authenticated_guest` 作为 `context` 传入，为每个请求返回已验证用户信息。

具有 `readonly` 权限时，U1 能看到 `tables` 和 `get_booking`，它们出现在 MCP 的 `tools/list` 响应中。权限为 `none` 时，列表中没有这两个工具，聊天模型也收不到它们。

要验证从聊天到审批的完整流程，请[离线测试智能体](../testing.md)。

## 小结

你复用了 `find_tables`，添加了输入输出验证，并检查了各用户的权限。三项行为都已在没有模型或 API 密钥的情况下完成测试。

每个新增工具都能定义自己的行为和访问规则。直接调用、聊天和 MCP 共用同一套实现和测试。
