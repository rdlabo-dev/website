---
title: "工具 · TypeScript"
sourceRevision: dfede8deb89e8df7b33c924b59ef408f2a2bdec688e10345620b8ad766a7f4a5
---

可以直接调用读取工具，让[智能体](agent.md)调用，或通过 [MCP](mcp.md) 公开。本示例使用 Node.js 24 和 Zod。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

## 读取

将代码保存为 `lookup.mjs`，然后运行 `node lookup.mjs`。无需模型或凭据。

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

## 上下文与权限

请为 MCP 显式设置 `enabled`。仅对公开数据使用 `enabled: true`。对于私有的 `booking` 工具，请使用 `enabled: (ctx: Context) => ctx.allowed`，并单独传入已登录调用者的上下文。

```ts
await booking({}, { context })
```

根据经过身份验证的请求构建上下文。将其中的服务客户端限定为只能执行获授权的操作，并在执行时重新检查访问权限。参见[私有预订示例](../../test/tools.ts)。

## 模式

`inputSchema` 用于验证参数对象。`outputSchema` 定义公开结果。返回数据前请排除私有字段。

直接调用支持异步 [Standard Schema V1](https://standardschema.dev/) 验证器。模型工具、结构化回复和 MCP 还要求支持 Standard JSON Schema V1。`agent.handle` 和 `agent.run` 使用相同的模式。参见[在 HTTP 中使用 ArkType](../../test/standard.mjs)。

Zod 对象保留严格的键检查。使用其他验证器时，可按需配置为拒绝未声明的字段。模型输入采用 draft-07，结果和 MCP 采用 draft-2020-12。请保证转换结果具有确定性，且能用输出模式表示，以便审批时重新验证输入。

## 变更操作

变更需要人工审批。若预览仅用于确认，请使用 `preview`。要在聊天中共享只读的估价结果，请使用 `previewInChat`。提交时请核对获批的修订版本，并提供 `reconcile`，以便按操作 ID 核实结果不明确的写入。

[审批与恢复](drafts.md) · [TypeScript 参考](../api/@agent-inside.core.md#tool)
