---
title: "上下文与历史记录"
sourceRevision: b5c3aa34f2149ff93bc6f7a5daf2bb801e7f3c4ab91603893847ff5e790ebd25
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

每轮最多生成五次。如果不需要修正，读取四页后还剩一次生成机会用于回答。最后一次生成只提供获授权的变更操作。如果模型仍要求读取，就会在审核或执行前以 `max_steps` 停止。提议的变更仍可经过审核和预览，交由人工审批。由于序列化后的运行时命令在附加以往对话前不得超过 16 KiB，累积的证据可能更早触发 `limit`。

## 限制

界面数据与历史对话合计不得超过 16 KiB。包括指令在内的指导信息序列化后不得超过 64 KiB。添加附件前，包含工具定义在内的整个模型请求也不得超过 64 KiB。

如果 [`AgentError`](recovery.md#stopped-turns) 的原因为 `limit`，请查看 `limitReason`（TypeScript）或 `limit_reason`（Python）。两个 SDK 还会在有数据时记录 `limitReason` 和 `totalTokens`。

| 原因 | 检查内容 |
| --- | --- |
| `request_size` | 问题不得超过 16 KiB。序列化后的指导信息和每次模型请求分别受 64 KiB 限制。请精简指令、历史记录或工具定义，对大型结果分页。即使首次请求未超限，审核或下次生成也可能超限。 |
| `token_budget` | 检查配置的预算以及生成和审核的用量。计数缺失或无效也会使设有预算的推理停止。 |
| 缺失 | 其他限制（例如上文分别针对证据和上下文的限制）仍会记录 `limit`，但不说明原因。 |

## 跟踪调用

传入现有日志记录器即可查看执行的工具、审核结论和每一步耗时。省略它可关闭 SDK 诊断。

```ts
const agent = createAgent({ model, tools, logger: console });
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript 将一个对象发送给 `debug`、`info`（NestJS 使用 `log`）、`warn` 或 `error`。也可以传入 Pino 或 Winston 实例。Python 发送可读消息，结构化字段位于 `record.agent_inside`。请在应用中配置级别和输出目标。例如，在独立脚本中使用 `logging.basicConfig(level=logging.DEBUG)`（适用于 Python）。使用 stdio 传输时，请勿将日志写入 stdout。

启用 debug 可查看单次调用。已完成和待处理的轮次使用 info，其他停止情况（如 `outcome_unknown`）使用 warning，错误使用 error。两个 SDK 都使用以下字段名。

| 字段 | 类型 | 出现条件 |
| --- | --- | --- |
| `message` | string | TypeScript 的日志条目。Python 单独记录可读消息。 |
| `event` | string | 始终存在。可为 `generate`、`tool.review`、`answer.review`、`read`、`preview`、`execute` 或 `turn`。 |
| `durationMs` | number | 每个事件的耗时。 |
| `operation` | string | 本轮操作，可为 `run`、`propose`、`approve`、`reject` 或 `restore`。 |
| `tool` | string | 工具名称（如有）。 |
| `verdict` | string | 审核结论（如有）。 |
| `tokens` | number | 模型调用报告的用量。 |
| `totalTokens` | number | 本轮用量（如已知）。 |
| `finishReason` | string | `completed`、`pending`、`outcome_unknown` 或[停止原因](recovery.md#stopped-turns)。 |
| `actionStatus` | string | 已保存的回执状态，可为 `completed`、`declined` 或 `not_executed`。 |
| `limitReason` | string | [具体限制](#limits)（如已知）。 |
| `failed` | Boolean | 调用引发异常。可能没有结束原因。 |

`execute` 事件记录回调耗时。请查看回执了解业务结果。已完成的轮次也可能记录被拒绝的操作。

对于 MCP 读取和变更操作轮次，将同一选项传给 `createMcpServer`、`create_mcp_server` 或 `register_tools`。直接调用有独立的诊断机制。请在 TypeScript 调用选项中传入日志记录器，或在 Python 中为名为 agent_inside.tools 的日志记录器启用 DEBUG。请使用不含个人数据的稳定工具名称。条目不包含提示词、参数、输出、异常消息、线程 ID 或操作 ID。

使用 `onProgress` 或 `on_progress` 在生成、审核和读取期间更新界面。进度回调引发异常会中断操作。SDK 会隔离日志记录器故障，保持进度流不变。
