---
title: "MCP 服务器与客户端（Python）"
sourceRevision: 59c186044f13c276f8af4f5aebededf864cfe42a112eefa5584740f8e2343abf
---

## 启动本地服务器

在本地试用公开的余位查询，无需模型或 API 密钥。

```sh
python -m pip install "agent-inside[mcp]"
```

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Check table availability tonight"""
    if guests < 1:
        raise ValueError("Specify at least one guest")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

```sh
python -m pip install uvicorn
```

```python
import uvicorn

uvicorn.run(app, host="127.0.0.1", port=8000)
```

## 调用工具

用 Streamable HTTP 客户端连接 `http://127.0.0.1:8000/mcp`。列出工具并调用 `tables`，传入 `{"guests": 4}`。应能看到 `19:00` 和 `20:00`。将人数改成六人后只剩 `20:00`。

对于私有数据，请在每次请求时[检查访问权限](../python/tools.md#2-pass-app-data-through-context)。

## 向现有服务器添加工具

连接传输层之前，在已有的 MCP SDK `Server` 实例上注册公开查询。

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

注册会安装列出和调用工具的处理程序。如果服务器已处理工具，就无法再注册。

对于 `x-mcp-header` 参数，不要设置 `Server.get_tool_input_schema`。SDK 会在调用者可见的工具中查找模式。

## 验证请求身份

在私有服务器上，[配置 OAuth 验证调用者](../python/authorization.md#protect-the-mcp-server-with-oauth)，并让预订服务检查预订归属。

## 在宿主中审批变更

[注册预订操作并获取用户决定](../python/approval.md#request-approval-over-mcp)。在显示提案之前保存服务器版本和线程 ID。

### 恢复丢失的答复

使用与服务器相同的变更操作和版本。将存储限定为已通过身份验证的用户和相应预订。断开连接后，用相同设置和所有者的最新上下文重新打开已保存的线程。不要重发 `tools/call`。

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

若仍待审批，请再次显示提案。用户明确批准后调用 `await update_booking(action_id=result.action_id, action="approve", **access)`。结果未知时，请[核实原操作](../python/approval.md#recover-when-no-response-arrives-after-approval)。

[MCP 服务器选项与访问规则](../reference/python-mcp.md)
