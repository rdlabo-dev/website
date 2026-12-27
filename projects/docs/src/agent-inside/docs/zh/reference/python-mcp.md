---
title: "MCP API 参考（Python）"
sourceRevision: c55e8b59e26bba70ad0584ee997b7dbfcf5340e7152da81843d49ae7a5cc56c3
---

## MCP 客户端的访问范围

SDK 列出工具时检查 [`enabled`](python-tools.md#check-access-with-enabled-and-context)，执行前再次检查。隐藏工具无法按名称调用。宿主对每个请求执行[授权](../python/authorization.md)。读取不会调用存储工厂。

查询返回数组时，MCP 2026-07-28 客户端直接接收数组。

### 允许立即执行

[更新预订的工具](../python/approval.md#ask-for-approval-before-running-a-tool)需要获批的修订版本。仅对无需修订版本即可写入的处理程序禁用审批。宿主可用托管的 `action_id` 查找回执。MCP 客户端不会收到此 ID。如果服务器公开的所有变更都能立即执行，请在注册时设置 `preview=False` 并省略 `approve`。保留限定范围的存储工厂以跟踪写入。客户端无法通过工具参数设置此选项。

## create_mcp_server

| 参数 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string | 是 | — | 服务器名称。 |
| `version` | string | 是 | — | 服务器版本。 |
| `title` | string | 否 | — | 服务器显示名称。 |
| `description` | string | 否 | — | 描述服务器提供的功能。 |
| `icons` | `mcp.types.Icon` 列表 | 否 | — | 每个图标必须有 `src`，可包含 `mimeType`、`sizes` 和 `theme`。 |
| `website_url` | string | 否 | — | 服务器网站，通过 `websiteUrl` 公开。 |
| `tools` | 工具序列 | 是 | — | 为每个工具设置 `enabled`。 |
| `instructions` | string | 否 | — | 告知客户端如何使用服务器。 |
| `tool_options` | 按工具名映射 | 否 | — | 自定义客户端看到的工具信息以及请求输入的方式。 |
| `configure` | 函数 | 否 | — | 在官方 `MCPServer` 上注册资源、提示和补全功能。 |
| `extensions` | 列表 | 否 | — | 安装官方 SDK 的扩展。 |
| `subscriptions` | 事件总线 | 否 | — | 通过共享总线向监听的客户端发布变更。 |
| `cache_hints` | 按方法映射 | 否 | — | 为可缓存的结果设置新鲜度和共享提示。 |
| `request_state_key` | `bytes` 或 `str` | 否 | 每个服务器实例随机生成 | 在处理同一输入请求的副本间共享密钥。 |
| `streaming` | Boolean | 否 | `False` | 设为 `True` 以允许 MCP 2026-07-28 通过 SSE 发送中间通知。简单调用可返回 JSON。长时间调用时，即使没有通知，Python SDK 也可能切换到 SSE 发送保活信号。默认仅发送最终结果。订阅流始终使用 SSE。 |
| `logger` | [日志记录器](logging.md) | 否 | 无 | 记录调用和轮次。 |
| `storage` | 函数 | 变更操作 | 无 | 将当前上下文映射到[线程存储](../python/storage.md)。 |
| `preview` | Boolean | 否 | `True` | 宿主的审批策略。 |
| `approve` | 函数 | 带预览的变更操作 | 无 | 以关键字参数接收 `offer` 和 `context`。直接或异步返回布尔值。立即写入时省略。 |
| `allowed_hosts` | 字符串列表 | 不使用 OAuth 时 | OAuth 资源的主机和端口 | 允许可信的 Host 请求头。 |
| `context` | 函数 | 私有工具 | 无 | 从请求解析调用者上下文，可异步执行。 |
| `auth` | AuthSettings | 使用令牌验证器时 | 无 | [OAuth 设置](../python/authorization.md#protect-the-mcp-server-with-oauth)。 |
| `token_verifier` | TokenVerifier | 使用 auth 时 | 无 | 验证访问令牌。 |

从 `name` 到 `website_url` 的字段标识服务器。MCP 2026-07-28 客户端通过 `_meta["io.modelcontextprotocol/serverInfo"]` 接收它们。使用旧版初始化握手的客户端会收到 `serverInfo`，位于 `initialize` 的结果中。

固定协议版本时[跳过发现](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle)的客户端需要缓存的服务器能力和说明，或通过 `server/discover` 请求获取它们。响应元数据中的服务器身份不包含这些信息。

工厂返回 ASGI 应用。要复用运行中的宿主，请[在其服务器上注册工具](../examples/python-mcp.md#add-tools-to-an-existing-server)。

## 为 MCP 自定义工具

将 `tool_options` 与 `tools` 一同传入。使用注册名作为键。

```python
tool_options = {
    "tables": {
        "title": "Available tables",
        "annotations": {"openWorldHint": False},
    }
}
```

- `title`、`icons`、`annotations` 和 `_meta` 在 `tools/list` 中描述工具。Agent Inside 根据工具推导 `readOnlyHint` 并拒绝冲突值。注解不会授予访问权限。
- `request_input` 在执行前接收官方服务器的请求上下文。返回 `InputRequiredResult` 以请求根目录、采样或征询用户输入。返回 `None` 以继续。不要信任回复和回传的状态。只有宿主的 `approve` 回调能批准待处理变更。
- `content` 接收已验证结果的副本。返回 MCP 内容块，例如文本、图片、音频、资源链接或嵌入的资源。原始结果仍可通过 `structuredContent` 获取。若渲染抛出异常，客户端将收到默认 JSON 文本和操作结果。

## 保护请求状态

[多轮请求](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)返回 `requestState` 时，`create_mcp_server()` 会自动保护它。Python SDK 加密并验证状态。通过 `ctx.params.get("requestState")` 读取已验证的值。每轮都要重新检查调用者权限。

状态在 10 分钟后过期。若值、目标或参数发生变化，工具执行前会返回 `-32602`。如需在重启后或跨副本继续，请使用相同的服务器名称并在 `request_state_key` 中提供相同密钥（至少 32 个随机字节）。两种 SDK 的传输格式不同，请将所有轮次路由到同一语言的实现。

将现有服务器传给 `register_tools()` 时，请在宿主安装官方 `RequestStateBoundary` 中间件。

## 添加服务器能力

SDK 在构建 ASGI 应用时调用一次 `configure`。使用官方 `MCPServer` 装饰器注册资源、URI 模板、提示和补全功能。例如，将 `configure=configure` 传给 `create_mcp_server()` 以公开每日菜单和提示。

```python
from mcp.server import MCPServer


def configure(server: MCPServer) -> None:
    @server.resource("menu://{day}")
    def daily(day: str) -> str:
        return f"Menu for {day}"

    @server.prompt(name="menu")
    def menu() -> str:
        return "What is on the menu today?"
```

扩展可以提供原生工具、资源、中间件和自定义方法。原生工具的名称不得与任何 Agent Inside 工具相同。宿主控制对原生工具、资源和提示的访问。如需复用 `enabled` 和审批流程，请通过 `tools` 注册函数。

如需发送变更通知，将 `InMemorySubscriptionBus` 实例传给 `subscriptions` 并在该实例上发布事件。总线仅供有权查看相同事件的调用者使用。设置 `cache_hints` 时，确保各调用者的专属结果保持私密。

HTTP 适配器仅确认客户端请求且受支持的通知类型。旧版连接不声明订阅支持，也不接收缓存提示。

若 `request_input` 返回输入请求，`create_mcp_server()` 和 `register_tools()` 都会向旧版客户端返回 `isError: true`，且不执行工具。缺少所需能力的 MCP 2026-07-28 客户端会收到 JSON-RPC 错误 `-32021`。

参阅[协议测试](../../test/protocol.py)中的菜单资源、提示、参数补全和订阅。

## register_tools

将现有的 `Server` 作为第一个参数传入。关键字参数 `tools`、`tool_options`、`context`、`storage`、`approve`、`preview` 和 `logger` 的作用同上。函数返回已安装处理程序的服务器。宿主管理传输和身份验证。

- [Python 参考](python.md#create_mcp_server)
- [注册测试](../../test/mcp_read.py)
