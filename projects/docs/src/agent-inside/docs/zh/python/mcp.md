---
title: "MCP 服务器 · Python"
sourceRevision: 21ca9c69da2c82090bf0450504ccf06aea626911bce22c40760e5653d2d9c432
---

MCP 客户端可以直接发现并调用 [`tables` 工具](README.md#read)，无需经过聊天智能体。客户端自行运行循环。服务器无需模型。

```sh
python -m pip install "agent-inside[mcp]==0.3.0"
```

## create_mcp_server

传入要公开的工具。公开查询工具 `tables` 设置了 `enabled=True`。省略 `enabled` 会导致注册失败。

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

### ASGI

在本地测试时，请设置 `allowed_hosts=["127.0.0.1:8000"]`，将工具和应用保存到 `restaurant.py`。安装 Uvicorn 后，运行 `python -m uvicorn restaurant:app`。将客户端连接到 `http://127.0.0.1:8000/mcp`。

在生产环境中请使用实际主机名。对于私有工具，请提供 `context` 回调，在每次请求时解析已通过身份验证的调用者身份。

关于调用者身份验证，请参见 [MCP 授权](../guides/authorization.md)。

### 客户端看到的内容

客户端列出工具时，会看到 `tables`，它接受一个整数参数 `guests`。在示例查询中，传入 `{"guests": 6}` 只会返回一个时段，即 `20:00`。协商使用 MCP 2026-07-28 的客户端会收到结构化内容 `["20:00"]`。旧版客户端会收到 `{"result":["20:00"]}`。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=tools, context=resolve_guest)
```

传入底层 SDK 的 `Server`。使用本地传输时，上下文回调可能收不到请求。注册时会安装列出工具和调用工具的处理程序，若服务器已在处理工具，则注册会被拒绝。对于变更操作，请提供 `storage` 和 `approve`，并将契约版本用作服务器版本。

对于 `x-mcp-header` 参数，请不要设置 `Server.get_tool_input_schema`，以便 SDK 在调用者可见的工具中查找模式。

## 在宿主中审批变更

MCP 与恢复流程应使用相同的[预订工具](drafts.md#define-an-action)、存储和版本。确认界面应先记录线程 ID，再等待已通过身份验证的用户做决定。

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

如果方案仍待确认，请再次显示。如果结果不确定，请[核实原操作](../concepts/recovery.md#restore-the-operation)。

[Python 参考](../api/python.md#create_mcp_server) · [注册测试](../../test/mcp_read.py)
