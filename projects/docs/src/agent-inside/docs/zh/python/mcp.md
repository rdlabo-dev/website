---
title: "保护工具并请求变更"
sourceRevision: f74dca4c5798c18cf86ba3f10d3c8b8552c9485c5e0f042198eaaba10032fcd9
---

从[只读服务器](README.md#expose-the-same-lookup-over-mcp)开始。每次调用都要提供可信的宿主上下文。如果应用已经验证了调用者身份，可以直接传入该上下文，跳过 OAuth 配置。

## 使用现有的 OAuth 签发方

签发方的验证器必须验证签名或进行令牌内省，检查签发方、有效期和声明，并返回**实际的**资源和权限范围。如果令牌缺少受众信息，切勿自行填入预期受众。MCP SDK 会检查资源和所需的权限范围。将已验证的身份映射到应用中的当前权限。不要将令牌放入工具参数、线程数据或模型输入中。请保持宿主的速率限制处于启用状态。

安装 wheel 包的 MCP 可选依赖。官方 Python SDK 提供中间件和资源元数据。请同时提供该 SDK 的 TokenVerifier 和 AuthSettings。

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

只使用一个可信的签发方。若请求访问特定客人的数据却没有用户身份，请拒绝请求。测试 `/.well-known/oauth-protected-resource/mcp` 的发现功能，以及受众无效（401）和权限范围不足（403）的情况。参见 [ASGI 测试](../../test/mcp_change.py)。

## 在宿主中审批变更

复用聊天中的[预订工具](drafts.md#from-a-question-to-a-confirmed-change)。与负责恢复变更的智能体共用同一套工具、存储和契约版本。这里由宿主获取[审批决定](../concepts/approval.md)。

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

恢复时，使用同一位获授权所有者的身份调用 `await Agent(**options).thread(id=thread_id).restore(context=context)`。MCP 服务器版本也用于标识已存储的契约。版本不同会返回 `thread_conflict`。切换前请使用原版本处理完尚未完成的操作。

宿主必须在等待前记录线程 ID，在可信界面中显示完整方案，并用布尔值返回这位已验证身份的用户对该方案的决定。切勿接受 MCP 参数中的审批标志。该流程不会运行模型。拒绝后会返回拒绝回执。批准变更后，系统会重新检查权限、修订版本、条款和有效期，并在调度前保存操作认领记录。只有状态和公开回执文本会通过 MCP 传输。

发生错误或断开连接时，**不要再次发起 tools/call**。请使用[宿主的智能体](drafts.md#from-a-question-to-a-confirmed-change)重新打开已记录的线程。新的 MCP 调用会创建另一份方案。请先[核实原回执](../concepts/recovery.md)。任何 MCP 客户端响应，包括仅通过 elicitation 收集的回复，都不能作为与身份绑定的审批。确认与恢复由宿主负责。

## 向现有服务器添加工具

请先注册工具，再连接传输层。宿主负责身份验证、速率限制、来源检查，以及资源和提示词的管理。

从 `agent_inside.mcp` 导入 `register_tools`。在底层 SDK Server 上调用 `register_tools(server, tools=tools, context=resolve_guest)`。回调会接收请求，使用本地传输时可能没有请求。适配器会接管两个工具处理程序，若服务器已经在处理工具请求，则拒绝注册。对于变更操作，请像上文一样提供 `storage` 和 `approve`，并将服务器版本设为契约版本。

参见[注册测试](../../test/mcp_read.py)。

对于带有 `x-mcp-header` 参数的工具，请不要设置 `Server.get_tool_input_schema`。MCP SDK 会根据调用者可见的工具检查请求。自定义查询会覆盖这项检查。
