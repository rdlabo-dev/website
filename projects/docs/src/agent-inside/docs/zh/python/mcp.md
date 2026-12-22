---
title: "MCP 服务器 · Python"
sourceRevision: 88382e200c09f56bfa30dfec94eeca79356fbf08f2ff71b2a7707e6d8dc75030
---

在本地启动一台提供公开查询的服务器。MCP 客户端自行运行循环，因此无需模型或 API 密钥。

```sh
python -m pip install "agent-inside[mcp]==0.3.0" uvicorn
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

传入底层 SDK 的 `Server`。对于私有工具，请提供 `context=resolve_guest`。使用本地传输时，上下文回调可能收不到请求。注册时会安装列出工具和调用工具的处理程序，若服务器已在处理工具，则注册会被拒绝。对于变更操作，请提供 `storage` 和 `approve`，并将契约版本用作服务器版本。

对于 `x-mcp-header` 参数，请不要设置 `Server.get_tool_input_schema`，以便 SDK 在调用者可见的工具中查找模式。

## 在宿主中审批变更

MCP 与恢复流程应使用相同的[预订工具](approval.md#define-an-action)、存储和版本。确认界面应先记录线程 ID，再等待已通过身份验证的用户做决定。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

### 恢复丢失的回复

断开连接后，请勿重复调用 `tools/call`。使用相同的配置和所有者的最新上下文重新打开已保存的线程。

```python
from agent_inside import Agent

actions = Agent(**options)
result = await actions.thread(id=thread_id).restore(context=context)
```

如果方案仍待确认，请再次显示。如果结果不确定，请[核实原操作](../guides/recovery.md#restore-the-operation)。

[Python 参考](../reference/python.md#create_mcp_server) · [注册测试](../../test/mcp_read.py)
