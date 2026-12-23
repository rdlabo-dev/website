---
title: "MCP 服务器 · Python"
sourceRevision: c67c855c7880966cccd7943549e6b66df447d2fd0205f06b3ff248cc661792bc
---

在本地启动一台提供公开查询的服务器。MCP 客户端自行运行循环，因此无需模型或 API 密钥。

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string | 是 | — | 服务器名称。 |
| `version` | string | 是 | — | 服务器版本。 |
| `tools` | 工具序列 | 是 | — | 为每个工具设置 `enabled`。 |
| `logger` | [日志记录器](../guides/context.md#observing-calls) | 否 | 无 | 记录调用和轮次。 |
| `storage` | 函数 | 变更操作 | 无 | 将当前上下文映射到[线程存储](approval.md#thread-storage)。 |
| `preview` | Boolean | 否 | `True` | 宿主的审批策略。 |
| `approve` | 函数 | 带预览的变更操作 | 无 | 以关键字参数接收 `offer` 和 `context`。直接或异步返回布尔值。立即写入时省略。 |
| `allowed_hosts` | 字符串列表 | 不使用 OAuth 时 | OAuth 资源的主机和端口 | 允许可信的 Host 请求头。 |
| `context` | 函数 | 私有工具 | 无 | 从请求解析调用者上下文，可异步执行。 |
| `auth` | AuthSettings | 使用令牌验证器时 | 无 | [OAuth 设置](../guides/authorization.md#python)。 |
| `token_verifier` | TokenVerifier | 使用 auth 时 | 无 | 验证访问令牌。 |

工厂返回 ASGI 应用。要复用运行中的宿主，请[在其服务器上注册工具](#add-tools-to-an-existing-server)。

将示例保存为 `restaurant.py`。MCP 要求显式设置 `enabled`。

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server("restaurant", version="1", tools=[tables],
                        allowed_hosts=["127.0.0.1:8000"])
```

```sh
python -m uvicorn restaurant:app --host 127.0.0.1 --port 8000
```

### 客户端看到的内容

在另一个终端中调用 `tables` 查询六人桌。预期只会返回 `20:00`。

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

在 Streamable HTTP 客户端中连接到 `http://127.0.0.1:8000/mcp`，然后列出工具。对于这次调用，MCP 2026-07-28 会返回结构化内容 `["20:00"]`。旧版客户端和上面的请求会收到 `{"result":["20:00"]}`。

### ASGI

在生产环境中请使用实际主机名。对于私有工具，请提供 `context` 回调。

## 在不同调用方之间共用权限检查

复用上面的 `tool` 和 `create_mcp_server`。聊天调用使用你已配置的模型，可能产生费用。示例中的客人可以查看 19:00 的预订。在应用中，请根据[已通过身份验证的请求](../guides/authorization.md)确定客人身份，并在服务中再次检查访问权限。

```python
from types import SimpleNamespace
from agent_inside import Agent

@tool(enabled=lambda guest: guest.can_view)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

tools = [booking]
guest = SimpleNamespace(can_view=True, time="19:00")
time = booking(context=guest)

async def ask(model, guest):
    return await Agent(model, tools=tools).run("When is my booking?", context=guest)

private_app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda request: request.state.guest)
```

在模型客户端保持打开时调用 `await ask(model, guest)`。对于 MCP，身份验证中间件必须为每个请求设置 `request.state.guest`。

如果访问被拒绝，直接调用会失败，聊天和 MCP 中也看不到该工具。

## 向现有服务器添加工具

将现有的 `server` 传给 `register_tools`，再传入关键字选项 `tools`、`context`、`storage`、`preview`、`approve` 和 `logger`，详见[工厂参数表](#create_mcp_server)。调用返回同一服务器。请在连接传输层前注册工具。宿主负责身份验证、速率限制、来源检查、资源和提示词。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

传入底层 SDK 的 `Server`。对于私有工具，请提供 `context=resolve_guest`。使用本地传输时，上下文回调可能收不到请求。注册时会安装列表和调用处理程序，并拒绝已处理工具的服务器。对于变更操作，请提供按调用者限定范围的存储工厂和 `approve`，并将契约版本用作服务器版本。

对于 `x-mcp-header` 参数，请不要设置 `Server.get_tool_input_schema`，以便 SDK 在调用者可见的工具中查找模式。

## 在宿主中审批变更

从自己的项目中导入[已定义的变更操作](approval.md#define-an-action)和适配器。存储工厂将每个请求限定为已通过身份验证的客人及其预订。确认界面在询问客人前记录工具 ID、版本、线程 ID 和显示的操作 ID。只有在客人明确做出决定后才返回布尔值。

```python
from agent_inside.mcp import create_mcp_server
from booking import update_booking
from mcp_ui import confirm_booking_change
from database import storage_for
from auth import authenticated_guest

version = "booking-v1"
app = create_mcp_server(
    "venue",
    tools=[update_booking],
    version=version,
    storage=storage_for,
    approve=confirm_booking_change,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

你的 `authenticated_guest(request)` 提供客人的预订服务。SDK 使用关键字参数 `offer` 和 `context` 调用界面回调。

如果服务器公开的所有变更都可以立即执行，请在注册时设置 `preview=False` 并省略 `approve`。保留限定范围的存储工厂以跟踪写入。客户端无法通过工具参数设置此选项。

如果审批期间条款发生变化，MCP 会要求用户在应用中审核新条款。
原决定不能授权新方案。SDK 每个请求只调用一次审批回调。
按下例重新打开已保存的线程，显示最新方案，并[重新征求决定](approval.md)。
请使用新方案的操作 ID。不要重复调用 `tools/call`。

### 恢复丢失的回复

使用[上文导入的](#approve-a-change-in-the-host)变更操作和存储工厂。将 MCP 服务器的存储范围限定为已通过身份验证的所有者和对应资源。恢复时使用相同范围。断开连接后，不要重复调用 `tools/call`。请使用相同配置和所有者的最新上下文重新打开已保存的线程。

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

若方案仍待审批，请再次显示。得到明确批准后，使用 `await update_booking(action_id=result.action_id, action="approve", **access)`。如果结果不确定，请[核实原操作](../guides/recovery.md#restore-the-operation)。

[Python 参考](../reference/python.md#create_mcp_server) · [注册测试](../../test/mcp_read.py)
