---
title: "在聊天和 MCP 之间共享查询"
sourceRevision: d17ac86ca279df19277c6a9fbe8b11b769548d1f6ef84a1adb90bded8630d802
---

让外部助手与应用内聊天使用同一个工具查询空位。外部助手提供模型。使用 [MCP 包](../../sdk/typescript/mcp/README.md) 提供 Streamable HTTP 服务。

## 共享权限规则

请将 [第一次交谈时使用的工具](README.md) 保留在范围内。同时，添加与 Core 相同版本的 MCP 包。

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  return mcp.handle(c.req.raw, { context: c.get('principal') });
});
```

首次查询使用 `enabled: true` 查询一个公开场所。对于私有餐桌，在共享工具上设置 `enabled: (user: VenueUser) => user.canViewTables`，并向聊天和 MCP 传入已认证用户。将查询绑定到 [调用者所在场所](../../sdk/typescript/mcp/README.md#supply-a-service-per-request)。

聊天和 MCP 使用相同的 `enabled` 谓词。传入中间件提供的可信上下文，并在服务中保留场所归属检查。使用持有者令牌时，请在构建调用者上下文时 [应用实际生效的 OAuth 作用域](../../sdk/typescript/auth/README.md#define-your-policy)。

## 检查调用者可见的内容

已禁用的工具无法被发现或直接调用。仅返回公开字段。报价时，请单独授予 [预览权限](tools.md#ask-what-would-change)，不与执行权限混用。通过 MCP 执行受保护写入时，[宿主必须自行收集并消耗批准记录](../../sdk/typescript/mcp/README.md#host-approval)。
