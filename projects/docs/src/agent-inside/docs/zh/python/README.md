---
title: "Python · 快速入门"
sourceRevision: ecb61c360ac6310c377f5416f1cdaaab53889c655244348449a889decafd6b79
---

定义一次工具，就能直接调用、从聊天智能体调用，或通过 MCP 服务器调用。三种方式使用相同的权限检查和审批规则。

## 1. 创建工具

`@tool()` 让智能体和 MCP 客户端能使用 Python 函数。SDK 根据参数和返回类型注解检查参数和结果。

示例中，餐厅每位客人收费 `$50`。我们将内存中的两人预订改为四人，无需模型或 API 密钥。

```sh
python -m pip install agent-inside
```

<!-- quickstart python -->

```python
from agent_inside import tool

booking = {"guests": 2}

def total(guests: int) -> int:
    return guests * 50

@tool(
    id="booking.update",
)
def update_booking(guests: int) -> str:
    """Change the number of guests on my booking."""
    booking["guests"] = guests
    return f"${total(guests)}"

result = update_booking(4)
print(result)  # $200
```

调用 `update_booking` 会立即更新预订并返回 `$200`。接下来的两步将添加权限检查，并让客人有机会核对价格。

## 2. 用 `enabled` 控制访问

用 `enabled` 控制谁可以运行工具。调用工具时，应用可通过 `context` 传入登录用户的 ID 或权限。SDK 会使用该上下文调用 `enabled`。

```diff
  @tool(
      id="booking.update",
+     enabled=lambda guest: guest.can_change,
  )
- def update_booking(guests: int) -> str:
+ def update_booking(guests: int, *, context) -> str:
```

返回 `True` 允许调用，返回 `False` 拒绝调用。此处应用已检查客人的权限并将结果保存在 `context.can_change` 中。

```diff
- result = update_booking(4)
+ result = update_booking(4, context=context)
```

如果 `can_change` 为 `False`，直接调用会在修改预订前引发 `PermissionError: Access denied`。

## 3. 预览变更

即使客人有权修改预订，也可能想先核对价格。添加 `preview` 即可在更新前暂停并等待审批。

```diff
+ def preview(guests, *, context):
+     return {
+         "revision": str(booking["guests"]),
+         "summary": "Change my booking?",
+         "changes": {"guests": guests, "total": total(guests)},
+     }

  @tool(
      id="booking.update",
      enabled=lambda guest: guest.can_change,
+     preview=preview,
  )
```

返回简短的 `summary` 和拟议的 `changes`，供客人审核。SDK 使用私有的 `revision` 检测预订变化。这里仅人数可变。以下每个示例均从最初的两人预订开始。

| | 当前 | 拟议 |
| --- | ---: | ---: |
| 人数 | 2 | 4 |
| 总价 | $100 | $200 |

处理实际预订时，请将影响方案的所有条件纳入修订版本。[保存时再次核对](approval.md#define-an-action)，每个操作 ID 最多写入一次。

## 4. 直接调用工具

表单可以将人数直接传给 `update_booking`。启用 `preview` 后，SDK 使用[仅限该客人的 `storage`](approval.md#thread-storage) 保存方案，直到客人做出决定。

```python
result = await update_booking(4, context=context, storage=storage)
```

当 `result.status` 为 `pending` 时，预订仍为两人。请显示 `result.summary`、`result.changes`、可能的警告和到期时间。如果客人选择批准，请将所显示方案的 `action_id` 传回同一函数。

```python
result = await update_booking(
    action_id=result.action_id, action="approve", context=context, storage=storage
)
```

如果客人拒绝，请使用 `reject`。若 `result.status` 再次为 `pending`，请显示新方案，使用新的 `action_id` 等待客人重新决定。只有 `executed` 才能确认更新已完成。

## 5. 在聊天中使用工具

将 `update_booking` 注册到 `tools` 中，让[聊天模型](agent.md)根据消息提出人数。应用仍负责提供 `context` 和 `storage`。重新打开已保存的方案时请使用相同的 `version`。

```python
from agent_inside import Agent

agent = Agent(model, tools=[update_booking], version="booking-v1")
result = await agent.run("Change my booking to four.", context=context, storage=storage)
```

[在 Playground 中试用](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py)。对 `$200` 的方案选择“Approve”。演示会在 SDK 重新核对方案前将价格提高到 `$220`。

工具及参数没有变化。客人同意的价格是 `$200`，所以新价格仍需审批。客人选择“Approve $220” 前，“Writes”一直为 0。

## 6. 通过 MCP 公开工具

在 [MCP 服务器](mcp.md#approve-a-change-in-the-host)上注册同一个工具，让客户端能够请求修改预订。客户端提供人数，应用仍负责控制审批。

```python
from agent_inside.mcp import create_mcp_server

server = create_mcp_server(
    "restaurant", version="booking-v1", tools=[update_booking],
    storage=storage_for, approve=confirm_booking_change,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

回调由应用提供。`authenticated_guest` 识别调用者，`storage_for` 选择其存储，`confirm_booking_change` 询问客人是批准还是拒绝。

[工具选项](tools.md) · [审批与存储](approval.md) · [运行时支持](../README.md#runtime-support)
