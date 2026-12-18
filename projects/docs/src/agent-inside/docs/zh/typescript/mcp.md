---
title: "在聊天和 MCP 之间共享查询"
sourceRevision: 4d24655d449eaf8275cd3dedcd379f9e28e410b6b11d756c81815dae4b97322e
---

让外部助手与应用内聊天使用同一个工具查询空位。外部助手提供模型。使用 [MCP 包](../../sdk/typescript/mcp/README.md) 提供 Streamable HTTP 服务。

## 离线试用

从包含 Node.js 22.19+ 版本的仓库目录中，使用 npm 运行 [空桌查询](../../examples/typescript/tables.mjs)。

```sh
npm ci
node examples/typescript/tables.mjs
```

Chat和MCP都为四位宾客打印出`7 pm or 8 pm`。这个示例使用了脚本化的模型以及内存中的客户端。不需要使用任何API键。

## 共享权限规则

请将 [第一次交谈时使用的工具](README.md) 保留在范围内。同时，添加与 Core 相同版本的 MCP 包。

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  const user = c.get('principal');
  return mcp.handle(c.req.raw, {
    context: {},
    allowedTools: user.canViewTables ? ['tables'] : [],
  });
});
```

中间件提供已认证的用户。将查询绑定到[调用者所属餐厅](../../sdk/typescript/mcp/README.md#supply-a-service-per-request)。

对于 [共享目录](tools.md#share-a-catalog-across-requests)，使用 `definePermissions` 来声明 `tables.read`。在 Core 的 `AgentAuth` 中，利用现有的会话和权限查询功能来进行聊天操作。在 MCP 的中间件中，将相同的查询结果传递给 `mcp.handle(request, { context, permissions })`，而不是列出各种工具的名称。在服务中仍然需要保留场地所有权相关的检查功能。可选的 [认证包](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp) 可以处理个人令牌或 OAuth 的相关操作。

## 检查调用者可见的内容

权限为空时，工具既不会出现在发现结果中，也无法直接调用。只返回公开字段。报价时，单独授予 [预览权限](tools.md#ask-what-would-change)，与执行权限分开。通过 MCP 执行受保护的写入时，[宿主必须获取并使用审批凭据](../../sdk/typescript/mcp/README.md#host-approval)。
