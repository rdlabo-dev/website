---
title: "MCP 服务器 · Python"
sourceRevision: 82abab9683a4dbad93a1eec086bfaf342ae63343b92ab7e9ee05097a015a036a
---

向 MCP 客户端公开[已启用的工具](README.md#context-and-permissions)。客户端自行运行循环。服务器无需模型。

`python -m pip install "agent-inside[mcp]==0.3.0"`

## create_mcp_server

对于应用中的公开工具 `tables`，请将 `example.org` 替换为自己的主机名，并将 `app` 挂载为 ASGI 应用。

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

请[验证请求身份](../guides/authorization.md)，并通过 `context` 回调为私有工具提供最新的上下文。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

从 `agent_inside.mcp` 导入 `register_tools`。在底层 SDK Server 上调用 `register_tools(server, tools=tools, context=resolve_guest)`。回调会接收请求，使用本地传输时可能没有请求。适配器会接管两个工具处理程序，若服务器已经在处理工具请求，则拒绝注册。对于变更操作，请提供 `storage` 和 `approve`，并将服务器版本设为契约版本。

参见[注册测试](../../test/mcp_read.py)。

对于带有 `x-mcp-header` 参数的工具，请不要设置 `Server.get_tool_input_schema`。MCP SDK 会根据调用者可见的工具检查请求。自定义查询会覆盖这项检查。

## 在宿主中审批变更

向用户征求意见前先记录线程 ID。与负责恢复变更的智能体共用[预订工具](drafts.md#from-a-question-to-a-confirmed-change)、存储和版本。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

断开连接后，请勿再次调用工具。要恢复操作，请以同一位获授权所有者的身份调用 `await Agent(**options).thread(id=thread_id).restore(context=context)`。

[宿主审批与恢复](../concepts/approval.md#mcp) · [Python 参考](../api/python.md#create_mcp_server)
