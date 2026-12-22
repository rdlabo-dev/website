---
title: "标准"
sourceRevision: 9ba1de8db7229e608bc7b0e791601a466fa6941334ad3e2fef7a0957af20e23e
---

工具会在本地验证参数值。模型和 MCP 客户端也需要了解可以发送哪些值。Agent Inside 可根据 [TypeScript 模式](../typescript/README.md#schemas)或 [Python 类型注解](../python/README.md#schemas)生成验证逻辑和参数说明。

[聊天端点](../guides/http.md)在 TypeScript 中使用 Fetch，在 Python 中使用 ASGI。应用自行决定如何验证请求身份和存储对话。

外部客户端使用 [MCP 工具](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)并自行运行智能体循环。[MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)管理对受保护资源的访问。应用逐项检查操作权限，并为具体变更获取[审批决定](approval.md)。
