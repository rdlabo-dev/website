---
title: "MCP 服务器 · Python"
sourceRevision: 0f1f4b6553ce941b23c4f982cb2e82a69945294604e9d17d64b074bb1551df03
---

在本地启动一台提供公开查询的服务器。MCP 客户端自行运行循环，因此无需模型或 API 密钥。

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

将代码保存为 `restaurant.py`（Python 3.12 或更高版本）。MCP 要求显式设置 `enabled`。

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

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

传入底层 SDK 的 `Server`。对于私有工具，请提供 `context=resolve_guest`。使用本地传输时，上下文回调可能收不到请求。注册时会安装列表和调用处理程序，并拒绝已处理工具的服务器。对于变更操作，请提供按调用者限定范围的存储工厂和 `approve`，并将契约版本用作服务器版本。

对于 `x-mcp-header` 参数，请不要设置 `Server.get_tool_input_schema`，以便 SDK 在调用者可见的工具中查找模式。

## 在宿主中审批变更

MCP 和恢复流程应使用相同的[预订工具](approval.md#define-an-action)、限定范围的存储和版本。确认界面应先记录工具 ID、版本、线程 ID 和显示的操作 ID，再等待已通过身份验证的用户做出决定。`storage_for(context)` 是应用适配器，其范围限定为已通过身份验证的所有者和对应资源。

```python
async def approve(*, offer, context):
    return await confirm_in_app(context, offer.thread_id, offer.action_id, offer)

options = dict(tools=booking_tools, version="booking-v1")
app = create_mcp_server(
    "venue",
    **options,
    storage=storage_for,
    approve=approve,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

如果服务器公开的所有变更都可以立即执行，请在注册时设置 `preview=False` 并省略 `approve`。保留限定范围的存储工厂以跟踪写入。客户端无法通过工具参数设置此选项。

如果审批期间条款发生变化，MCP 会要求用户在应用中审核新条款。
原决定不能授权新方案。SDK 每个请求只调用一次审批回调。
按下例重新打开已保存的线程，显示最新方案，并[重新征求决定](approval.md)。
请使用新方案的操作 ID。不要重复调用 `tools/call`。

### 恢复丢失的回复

将 MCP 服务器的存储范围限定为已通过身份验证的所有者和对应资源。恢复时使用相同范围。断开连接后，不要重复调用 `tools/call`。请使用相同配置和所有者的最新上下文重新打开已保存的线程。

```python
access = dict(context=context, storage=storage_for(context), version=options["version"])
result = await update.restore(thread_id, **access)
```

若方案仍待审批，请再次显示。得到明确批准后，使用 `await update(approve=result.action_id, **access)`。如果结果不确定，请[核实原操作](../guides/recovery.md#restore-the-operation)。

[Python 参考](../reference/python.md#create_mcp_server) · [注册测试](../../test/mcp_read.py)
