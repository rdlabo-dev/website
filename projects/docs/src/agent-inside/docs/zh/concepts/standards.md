---
title: "标准"
sourceRevision: d8df449d9982066a3fb39092e321b271922f60fdc91efdfe17a0df517570ee3a
---

Agent Inside 基于应用可能已支持的标准。现有输入验证、HTTP 路由和身份提供商都可以保留。

## Standard Schema 与 JSON Schema

验证器检查值。模型和 MCP 客户端还需要知道可发送的值。在 TypeScript 中，一个模式即可兼顾两种用途。

支持 [Standard Schema V1](https://standardschema.dev/) 的验证器让工具能复用应用的输入验证。如果还支持 Standard JSON Schema V1，SDK 可用同一定义为模型和 MCP 客户端生成说明。参阅[选择模式](../reference/typescript-tools.md#schemas)。

## Python 类型提示

SDK 根据[函数注解](../reference/python-tools.md#schemas)推导输入和输出。用文档字符串向模型说明函数用途，用 [TypedDict](../../test/tools.py) 定义记录公开的字段。

## Web 标准

在 TypeScript 中，`agent.handle(request)` 接收 Fetch 的 `Request` 并返回 `Response`。在 Python 中，可以将智能体挂载到 ASGI HTTP 路由。两者使用[相同的聊天协议](../examples/http.md)。

## MCP 与授权

[MCP 工具规范](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)让客户端能发现并调用公开的操作。调用顺序由客户端控制。

可以用[现有令牌签发方](../README.md#mcp)为受保护资源提供 [MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)。应用决定调用者可访问哪些记录。仅凭令牌无法授权具体变更。

官方 SDK 负责 [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) 和协议协商。应用无需实现传输层即可向 MCP 客户端公开现有工具。

## 连接模型

支持 [AI SDK 提供商规范](https://ai-sdk.dev/providers/community-providers/custom-providers)或 [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) 的端点允许切换模型，同时保留原有工具定义和预订服务逻辑。
