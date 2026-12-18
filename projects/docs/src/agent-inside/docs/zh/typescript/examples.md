---
title: "示例"
sourceRevision: 055e3d56c7e3cb0d968d6d58f768b1f4f5a52038199103c683c7742f5cbef5dd
---

在仓库根目录运行 `npm ci`。下表中的示例使用本地数据和预设的模型响应。

| 从…开始 | 从仓库的根目录中删除这些文件/目录。 | 需要注意的事项/应该留意的内容 |
| --- | --- | --- |
| [空桌情况](../../examples/typescript/tables.mjs) | `node examples/typescript/tables.mjs` | 无论是Chat还是MCP，都显示有四位客人会在晚上7点或8点左右到达。 |
| [预订变更](../../examples/typescript/approval.mjs) | `node examples/typescript/approval.mjs` | 通过 MCP 询价，在应用内确认，然后重复提交同一决策。请检查 SQLite 是否只记录了一次变更。 |
| [音乐库](../../examples/typescript/music.mjs) | `node examples/typescript/music.mjs` | 两位听众提出相同的问题。聊天和 MCP 都返回当前听众最后收藏的歌曲。 |
| [仅聊天](../../examples/typescript/example.mjs) | `npm run example` | 智能体调用 `stock` 并回答库存数量。 |
| [只有MCP](../../examples/typescript/mcp.mjs) | `npm run example:mcp` | 官方客户端列表中包含的客户端数量为 `stock`，但这些客户端都没有模型。 |
| [聊天和 MCP 共享工具](../../examples/typescript/support/inventory.mjs) | `npm run example && npm run example:mcp` | 两者都导入了相同的`tools`映射。请修改红色计数一次，然后重新运行这两个操作。 |
| [进行聊天，同时拥有共享权限的MCP](../../examples/typescript/shared.mjs) | `npm run example:shared` | 已登录的用户和具有特定权限的令牌，会使用相同的库存策略。 |
| [服务器和设备的历史记录](../../examples/typescript/history.mjs) | `node examples/typescript/history.mjs` | 比较最新库存查询与页面重试后取回的上一次回答。 |
| [餐厅订单预估费用](../../examples/typescript/restaurant/) | `node examples/typescript/restaurant/index.mjs` | 请查看包含HTTP和MCP的订单估算情况，其中分别列出了业务预算和令牌预算。 |

对于服务器集成，可以尝试使用[与 Hono 配合使用的 Workers AI 处理程序](providers/cloudflare.md#use-the-handler-with-hono)或[NestJS 库存演示](../../examples/typescript/serverless-nestjs/README.md#inventory-demo)。这两种方法都包含了对本地环境的检查，同时还有基于脚本的模型响应机制。

## 检查共享权限

已登录的用户以及具有 MCP 权限的令牌都能看到 `red: 12 bottles` 的值。尝试使用 `npm run example:shared -- shortage` 进行第二次读取操作。两种方式的读取结果都是 `{"sku":"red","missing":8}`，而目标数量则是 20 瓶。如果你想自己尝试一下，可以在 [staff-tools.mjs](../../examples/typescript/support/staff-tools.mjs) 中的 `shortage` 旁边添加一个新的读取操作，并将该操作的名称写在 `--` 之后。离线模型会向所选的读取操作发送 `{ sku: 'red' }` 的值。这两种读取操作都需要 `inventory.read` 权限。而 MCP 令牌则只拥有这一权限。

请使用 `npm run playground -- --shared shortage`，以交互方式尝试对相同的SKU进行读取操作。对于自然语言处理来说，`npm run playground -- --shared --openrouter` 或 `npm run playground -- --shared --vercel` 可以结合共享工具来发送 **付费请求**。仅使用合成数据即可。示例中的签名是以演示用户的身份输入的。如果用于独立项目，请先安装 [提供者依赖项](providers/README.md)。

## 试用交互环境

运行 `npm run playground`，然后输入 `red` 或 `blue`，接着点击 `/new` 以重新开始操作，或者点击 `/exit` 来退出。[离线设备/设施](../../examples/typescript/support/local-provider.mjs) 可以接受纯文字形式的SKU信息，并且会始终进行批准操作，同时还会模拟令牌的计数情况。

对于自然语言处理，请设置相应的服务器密钥，然后明确运行 `npm run playground -- --openrouter` 或 `npm run playground -- --vercel`。这些模式为 **发起付费请求**。可以尝试输入“多少瓶是红色的？”，然后再输入“如果我们使用六瓶红色的瓶子，那么还剩下多少瓶？”

## 将预订示例投入生产

预订示例中只有一位顾客和一条预订记录。它使用进程内的 HTTP 客户端和私有目录。每次尝试审批时都会重新打开 SQLite，并在新智能体中重新加载线程。

| 边界 | 用其他内容替换这个演示内容。 | 在发布之前进行验证 |
| --- | --- | --- |
| 身份 | 每次请求都要[解决当前会话和相关的 grant 问题。](http.md#per-user-tool-permissions)。将服务绑定到所选预订。 | 其他用户无法引用或引用该操作。仅可查看的令牌无法列出或调用该操作。 |
| 确认 | 在您的用户界面中显示目标、变更信息以及警告信息。[继续执行已存储的命令](confirmation.md)需要做出明确的决策。 | 在点击之前，请先更改价格。客人必须在保存之前看到新的条款内容。 |
| 持久化 | 请使用 [具有跨员工锁定的耐用存储装置](confirmation.md#storage-and-failure-recovery)。在调用该服务之前，请先保存该声明。 | 重新启动该工作线程，然后重新执行该决策过程。请检查相关的收据和预订信息。 |
| 业务写入 | 同时，通过更改操作及其唯一的记录，来原子性地检查当前的所有权和版本信息。 | 模拟提交后响应丢失的情况。重试前请[请核对一下收据的内容是否正确。](confirmation.md#reconcile-an-uncertain-write)。 |

请将 MCP 设置为只读状态，以适用于此工作流程。为了允许通过 MCP 进行确认后的写入操作，需要设置 [主机必须收集并消耗自己的批准信息。](../../sdk/typescript/mcp/README.md#host-approval)。该聊天记录属于原始线程中的内容。

## 检查更正

从结账流程中运行`npm run demo`。尽管问题要求的是红色，但脚本模型却选择了蓝色。在库存工具运行之前，审核人员要求进行修正。

```text
How many red bottles are in stock?
routine (rejected arguments) → routine (accept) → called stock → routine (accept)
12 red bottles in stock. · 25 tokens
Rejected blue before execution. Inventory reads: red
```

这25个模拟的令牌中，包含了那些被拒绝的尝试。之后，该演示程序会处理后续的请求，阻止那些未经确认的写入操作，同时也会阻止那些超出预算的请求。

为了在你的应用中进行相应的修正，请参考[观察一次运行过程](api.md#observing-a-run)。如需了解完整的集成方式，请查看[餐厅应用](restaurant.md)是如何在聊天界面、自己的界面以及MCP中共享股票查询功能的。
