---
title: "上下文与历史记录"
sourceRevision: e9343072250d510a9fefc666e46c07acebb5e8ad34856d400ce3d2c1e6593b72
---

客人在查看 West 门店时问：“有多少个座位？”模型需要知道门店名称，而工具需要知道已通过身份验证的客人有哪些权限。

| 字段 | 传入的内容 | 生成模型和审核模型能否看到？ |
| --- | --- | --- |
| `context` | 当前调用者可用的服务和权限 | 不能，除非工具返回这些信息 |
| `ephemeral` | 本轮的公开信息，例如选中的门店 | 能 |
| `instructions` | 可信的规则，例如“以日元报价” | 能 |
| `prior` | 提供给 `agent.run` 的历史问答对 | 能 |

将调用者获准使用的服务作为 `context` 传入。[TypeScript](../typescript/mcp.md#share-permissions-across-callers) 和 [Python](../python/mcp.md#share-permissions-across-callers) 示例在直接调用、聊天和 MCP 中复用同一套权限检查逻辑。

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

在 Python 聊天示例中，请将此调用放在 `main()` 的 `async with` 代码块内，紧接在创建 `agent` 之后。

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## 对话历史

使用 `prior` 传入应用管理的历史记录，例如 `[["Dinner?", "How many guests?"]]`。线程和 [HTTP](http.md) 各自管理自己的历史记录。请在服务器端调用 `handle` 时设置 `context`、`instructions` 和 `ephemeral`。

这些字段不会作为对话历史保存。回复和调用提案可能重复模型看到的信息。

只有问题和最终回复会带入后续对话。工具结果和游标不会自动沿用。运行时会优先丢弃最早的问答对，将历史记录限制在 32 对以内，且序列化后不超过 16 KiB，不会生成摘要。最近一次变更操作的回执是个例外。运行时可以丢弃对应的问题，保留回执，即使序列化后的历史记录仍超过 16 KiB。待审批的方案会单独存储。即使可用工具相同，也要将存储范围限定在相应的客人和资源内。请向服务重新核实重要事实。即便只执行了读取，生成的文本也可能误称操作已成功。

## 分页

如需计数或求和，请交给应用计算。要浏览数据，请提供一个普通的读取工具，通过公开结果模式返回 `{ items, nextCursor }`。在应用中验证游标以及每一页的访问权限。参见 [TypeScript](../../test/agent.mjs) 和 [Python](../../test/agent.py) 示例。

每轮对话允许生成五次。如果无需纠错，读取四页后还可以生成一次回答。最后一次生成时，模型只能选择已获授权的变更操作。如果模型仍请求读取或估价，本轮就会在审核或执行前以 `max_steps` 结束。提议的变更仍可经过审核并生成预览，供人工审批。由于运行时命令在附加历史对话前，序列化后的大小不得超过 16 KiB，累积的依据可能导致本轮更早触发 `limit`。

## 限制

界面数据与历史对话合计不得超过 16 KiB。包括指令在内的指导信息序列化后不得超过 64 KiB。添加附件前，包含工具定义在内的整个模型请求也不得超过 64 KiB。

## 跟踪调用

使用宿主的跟踪器包装 `run`、`resume` 和 `restore`。记录操作、结束原因及报告的 token 数量。使用 `onProgress` 或 `on_progress` 监听生成、审核和读取事件。这些事件不记录写入或恢复的耗时。请勿在跟踪记录中包含用户数据。在观察器内部处理导出器故障，避免影响外部操作。进度回调抛出异常会中断操作。
