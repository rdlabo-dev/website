---
title: "标准"
sourceRevision: e116e2d3be07c31ca5ad2bb8cfce3c62403d284aa94cfd0eee9d7e82aed019c5
---

Agent Inside 使用应用已实现的契约。你可以保留现有的验证逻辑、HTTP 路由和身份提供方。

## Standard Schema 与 JSON Schema

验证器检查值是否有效。模型或 MCP 客户端还需要了解可以发送哪些值。在 TypeScript 中，一个模式就能同时满足这两项需求。

直接读取使用 [Standard Schema V1](https://standardschema.dev/)。模型、结构化回答和 MCP 还需要 Standard JSON Schema V1。请参见[模式选择](../typescript/README.md#schemas)。[ArkType 示例](../../test/standard.mjs)展示了如何在不安装 Zod 的情况下测试 HTTP。

## Python 类型提示

SDK 根据[函数注解](../python/README.md#schemas)推导输入和输出。文档字符串告诉模型函数的用途。对于记录，请使用 [TypedDict](../../test/tools.py) 描述其公开字段。

## Web 标准

TypeScript 智能体接收 Fetch `Request` 并返回 `Response`，调用方式为 `agent.handle(request)`。Python 智能体接入 ASGI HTTP 路由。两者使用[相同的聊天协议](../guides/http.md)。

## MCP 与授权

[MCP 工具协议](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)允许客户端发现并调用你公开的操作。客户端自行运行循环。

对于受保护的资源，[MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)可以使用[现有的签发方](../guides/authorization.md)。应用负责决定调用者可以访问哪些记录。仅凭令牌无法确认某项具体变更。
