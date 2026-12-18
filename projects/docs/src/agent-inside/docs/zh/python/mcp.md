---
title: "在聊天和 MCP 之间共享工具"
sourceRevision: 6b1281777f63ad3a74e05c5c9d075289329778f71d5bb1a73c516dd6faa109ba
---

外部助手可以使用与应用内聊天相同的 Python 函数查询可用时段。助手提供模型。服务器使用[官方 Python SDK](https://github.com/modelcontextprotocol/python-sdk) 实现无状态 Streamable HTTP。若要更新数据，请[提供带版本的操作](#offer-a-change)。应用负责[审批和提交](confirmation.md)。

## 离线试用

在 Linux 操作系统上，使用 CPython 3.12+版本，支持 x86_64 和 arm64 架构。同时，也支持 macOS arm64 或 Windows x86_64 平台。从仓库的根目录开始，执行相关操作即可。

```sh
# 安装 Rust 后，在仓库根目录运行
python -m pip install './sdk/python[mcp]'
python -I examples/python/shared.py
```

[例子](../../examples/python/shared.py) 使用的是官方的 MCP 客户端。无论是聊天功能还是 MCP 功能，都可以通过 `7 pm or 8 pm` 来实现。无需使用套接字或 API 密钥。对于实时运行的 Chat Completions 模型，需要安装 `[chat,mcp]`。

## 共享权限规则

将该场所与经过身份验证的调用者进行关联。使用当前的会员信息以及认证层提供的凭证范围。这两个值都不是来自模型参数或MCP请求元数据中的内容。

```python
from agent_inside import Agent, authorized_tools
from agent_inside.mcp import create_mcp_server

def tools_for(principal):
    def tables(guests: int) -> list[str]:
        """Find tables tonight"""
        if guests < 1:
            raise ValueError("Expected at least one guest")
        return principal.venue.find_tables(guests)

    return authorized_tools({tables: ["tables.read"]},
                            current=principal.permissions, scopes=principal.scopes)

def chat(model, principal):
    return Agent(model, tools=tools_for(principal))

app = create_mcp_server(
    "restaurant", allowed_hosts=["booking.example.com"],
    tools=lambda request: tools_for(request.state.user),
)
```

启用 lifespan 协议运行返回的 ASGI 应用。在 `/mcp` 前接入身份验证中间件。每次请求都要核验凭据，将当前用户、租户、权限和作用域载入 `request.state.user`。调度前拒绝未经身份验证的请求。若为挂载的应用，请在父应用的 lifespan 中运行 `app.router.lifespan_context(app)`。

## 检查调用者可见的内容

- `tools(request)` 可以同步或异步执行。仅返回已获授权且无副作用的函数。空列表会隐藏所有读取操作。列出或调用工具时都会重新解析目录，按名称调用也不例外。
- `authorized_tools` 要求两组授权都包含所有必需权限。如果宿主已筛选函数，请直接返回该列表。在服务中检查对象级权限。不要将写入处理程序注册为读取工具。
- 客户端可以看到文档字符串、参数模式、声明的输出模式和[公开结果](tools.md#select-public-fields)。请在查询中筛选公开字段。适配器会在调度前拒绝无效输入，并隐藏处理程序的异常详情。
- 响应包含 JSON 文本和结构化内容。旧版协议将记录保留在顶层，把非对象值包装在 `result` 下。对于 `PublicStock | None`，找不到记录时返回 `{"result": null}`。启用 MCP 前，请检查[哪些字段可公开](tools.md#validate-a-read-result)。结果大小上限为 1 MiB。
- 在 `allowed_hosts` 中填写 HTTP 主机名，包括非标准端口。必要时在 `allowed_origins` 中列出可信的浏览器来源。默认每个服务器实例每秒最多调用工具 100 次。在本地配置 `max_calls_per_second`，并在网关执行分布式配额限制。

## 提供变更操作

复用聊天中的[智能体和预览](tools.md#preview-a-change)。此服务器要求中间件验证请求身份并提供可信的操作 ID、日志和请求范围内的服务。

```python
from agent_inside.mcp import create_mcp_server

def booking_server(agent):
    def operation(request, name, args):
        ctx = request.state.booking
        return ctx.operation_id, ctx.journal

    return create_mcp_server(
        "booking", tools=agent, allowed_hosts=["booking.example.com"],
        context=lambda request: request.state.booking, operation=operation,
    )
```

没有 `operation` 解析器时，适配器会隐藏写入操作。只有带版本的操作才符合条件。直接调用会跳过模型推理。解析器必须将稳定的业务 ID 和持久化日志绑定到已验证的租户、用户和目标操作。重试时复用它们，绝不能从模型参数推断身份。待处理操作应继续使用原来的传输方式。使用相同 ID 发起不同调用会导致冲突。

收到 `confirmation_required` 时，在应用中审核待处理的私有记录。支持表单信息收集的客户端可以请求重新检查，但其响应不能授予批准。其他客户端可以用相同参数再次调用。应用必须以原子方式核验并领取[完全匹配的批准记录](confirmation.md#resume-the-operation)。MCP 仅传递状态。如果响应丢失，服务器会尝试核对回执，后续调用可以继续核对。遇到 `outcome_unknown` 时，保留原 ID 并检查业务记录，切勿再次写入。遇到 `thread_conflict` 时，停止操作并检查绑定关系。确认 `not_executed` 后需要发起新操作。

## 资源和提示词

将 `title`、`description`、`website_url`、`icons` 和 `instructions` 传给 `create_mcp_server`，提供服务器信息。工具可以使用 `tool_metadata={"tables": {"title": "Table availability"}}`。可见工具只能附加 `title`、`icons` 和 `_meta`。

对 `on_list_resources`、`on_list_resource_templates`、`on_read_resource`、`on_list_prompts`、`on_get_prompt` 和 `on_completion` 复用已安装的 MCP SDK 的异步回调。每个回调都会收到 SDK 请求上下文和参数。请在每个回调中检查已验证的主体，包括直接读取和提示词请求。工具授权不包含资源或提示词访问权限。参见[离线服务器和客户端](../../examples/python/shared.py)。
