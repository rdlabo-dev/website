---
title: "日志记录"
sourceRevision: "593673f9e2c68c6d61b5a889af300b74e1aff2611dfc087e6a3f1eb3399f4d94"
---

传入现有的日志记录器，即可查看执行了哪些工具、审核器做出了什么决定，以及每个步骤耗时多久。SDK 默认关闭诊断日志。

```ts
const agent = createAgent({ model, tools, logger: console })
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript 将一个对象发送到 `debug`、`info`（在 NestJS 中也可使用 `log`）、`warn` 或 `error`。你也可以传入 Pino 或 Winston 实例。Python 发送一条可读消息，并将结构化字段放在 `record.agent_inside` 中。在应用内配置日志级别和输出位置。例如，在独立的 Python 脚本中使用 `logging.basicConfig(level=logging.DEBUG)`。使用 stdio 传输时，请勿将日志写入 stdout。

启用 debug 级别可查看每次调用。已完成和待处理的交互使用 info 级别。其他停止情况（如 `outcome_unknown`）使用 warning 级别。错误使用 error 级别。两个 SDK 都使用以下字段名。

| 字段 | 类型 | SDK 记录的内容和时机 |
| --- | --- | --- |
| `message` | string | TypeScript 日志条目。Python 单独记录可读消息。 |
| `event` | string | 始终提供。取值为 `generate`、`tool.review`、`answer.review`、`read`、`preview`、`execute`、`routing`、`compression` 或 `turn`。 |
| `durationMs` | number | 每个事件的耗时。 |
| `operation` | string | 本轮操作，取值为 `run`、`propose`、`approve`、`reject` 或 `restore`。 |
| `tool` | string | 工具名称（如有）。 |
| `verdict` | string | 审核决定（如有）。 |
| `purpose` | string | 内部模型调用的用途，取值为 `classify` 或 `compress`。普通生成不含此字段。 |
| `tier` | string | `routing` 事件和分层 `generate` 事件中实际使用的路由层级，取值为 `routine`、`reasoning` 或 `advanced`。 |
| `classification` | string | 路由结果，取值为 `selected`、`below_threshold` 或 `invalid`。 |
| `confidence` | number | 分类器报告的原始置信度（值有效时）。该值未经概率校准。 |
| `compressionOutcome` | string | 压缩结果，取值为 `accepted`、`invalid`、`unavailable`、`skipped_budget`、`skipped_request_size` 或 `skipped_oversized_pair`。 |
| `tokens` | number | 模型调用报告的用量。 |
| `totalTokens` | number | 已知时为本轮用量。只要有一次模型调用未报告用量或失败，即使之前的调用报告了用量，总数也未知。 |
| `finishReason` | string | `completed`、`pending`、`outcome_unknown` 或[停止原因](errors.md#when-a-turn-stops)。 |
| `actionStatus` | string | 已保存的回执状态，取值为 `completed`、`declined` 或 `not_executed`。 |
| `limitReason` | string | [具体限制](context.md#limits)（如已知）。 |
| `failed` | Boolean | 调用抛出了异常。此时可能没有结束原因。 |

`execute` 事件记录回调的耗时。要确认业务结果，请检查回执。即使本轮已完成，其中的操作也可能已被拒绝。`routing` 和 `compression` 事件记录执行核心在本轮做出的决定。要了解分类或压缩调用的耗时和用量，请查看带有 `purpose` 字段的 `generate` 事件。

对于 MCP 读取和操作轮次，请将同一选项传给 `createMcpServer`、`create_mcp_server` 或 `register_tools`。直接调用使用独立的诊断机制。请在 TypeScript 调用选项中传入日志记录器，或为名为 agent_inside.tools 的 Python 日志记录器启用 DEBUG 级别。工具名称应保持稳定且不含个人数据。日志条目不含提示词、参数、输出、异常消息、线程 ID 或操作 ID。应用自身的日志也应避免记录线程 ID 和提案 ID。

使用 `agent.stream()` 可在压缩（`compress`）、生成（`generate`）、选择工具（`tool`）、审核（`review`）、查询（`read`）和预览（`preview`）期间更新界面。SDK 会隔离日志记录器故障，避免影响流式更新。
