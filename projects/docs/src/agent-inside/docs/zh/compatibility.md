---
title: "1.x 的兼容性"
sourceRevision: 6bd89600ff129be322486578a765fb8f3f640e5ca04efa9d9caa729eb896fe39
---

从 1.0 开始，补丁版本用于修复缺陷，次要版本可以新增向后兼容的功能。按文档使用 API 的现有调用方在升级后应能继续正常运行。移除导出项、新增必填参数、更改默认审批行为，或为封闭的结果或事件联合类型添加新成员，都需要发布新的主版本并提供迁移指南。对于原本就违反文档所列验证或授权规则的请求，修复缺陷后可能会拒绝处理。

## 公开的导入项

[TypeScript 参考](reference/typescript.md)和 [Python 参考](reference/python.md)列出了公开的签名和类型。

| TypeScript 导入路径 | 运行时导出项 |
| --- | --- |
| `@agent-inside/core` | `createAgent`、`tool`、`memoryStorage`、`durableStorage`、`webStorage`、`AgentError`、`VersionConflictError` |
| `@agent-inside/core/cloudflare` | `workersProvider`、`workersJev` |
| `@agent-inside/core/openrouter` | `openRouterJev` |
| `@agent-inside/core/redis` | `redisStorage` |
| `@agent-inside/core/vercel` | `vercelDecisions` |
| `@agent-inside/mcp` | `createMcpServer` |
| `@agent-inside/auth` | `protectMcp` |

| `agent-inside` 包中的 Python 导入路径 | 公开名称 |
| --- | --- |
| `agent_inside` | `agent_inside.__all__` 中的名称，包括 `Agent` 和 `tool` |
| `agent_inside.providers` | `chat`、`decision`、`create_openai`、`create_google` |
| `agent_inside.redis` | `redis_storage` |
| `agent_inside.mcp` | `create_mcp_server`、`register_tools` |

内部模块、生成文件的路径和原生绑定可能随版本变化。更新提供商或 MCP SDK 前，请检查[依赖项兼容性](dependencies.md)。

## 调用方可以穷举处理的情况

两个 SDK 中的 `Result.status`、`StreamEvent.type`、`ProgressStage`、`AgentError.reason` 和 `AgentError.limitReason`（Python 中为 `limit_reason`）都有固定的取值集合。新增、移除或重命名其中的任何值都需要发布新的主版本。次要版本可以向 `Usage` 或 HTTP 响应添加可选的元数据。继续处理现有字段，忽略不认识的元数据即可。

## Python 工具参数

工具需要宿主上下文时，请将 `context` 声明为仅限关键字参数。对于读取工具，`revision`、`action_id` 和 `storage` 等其他名称可用作业务输入。直接调用读取工具时，只有当函数未声明同名参数时，才会忽略调用方传入的 `storage`。

向智能体注册变更操作时，请将 `revision` 和 `action_id` 都声明为仅限关键字参数，或同时省略这两个参数。SDK 会从操作的输入模式中排除这两个参数和 `context`。装饰器保留以下名称：`preview`、`storage`、`version`、`approval_timeout_ms`、`action`、`hash`、`expected_version`、`approve` 和 `reject`。将现有业务输入的名称设为保留名称或将其改为宿主参数，都需要发布新的主版本。

## 升级时的兼容性保证

- **存储。** 只要身份验证范围、工具契约和契约版本不变，较新的 1.x SDK 就能加载较早的 1.x 版本保存的线程。请原样保留不透明的线程状态，并在 `ThreadStorage.save` 中实现原子版本检查。线程版本用于跟踪并发写入。应用独立设置契约版本，不受 SDK 发布版本影响。更换工具或回滚前，请参阅[迁移已保存的线程](migration.md)。
- **HTTP。** 继续使用文档列出的[请求、状态码和响应字段](reference/http.md)。允许响应中出现额外的可选字段。根据结构化的状态和[错误原因](reference/errors.md)选择处理分支。面向用户的消息文本可能会改变。
- **流式传输。** 将 `text` 视为临时文本，收到 `reset` 时将其清空。等待 SDK 流返回结果，获取最终答复和本轮用量。使用 HTTP 时，请同时处理 `result` 和 `error` 这两种 SSE 终止事件。两者都不包含用量信息。分块边界、时间间隔和模型输出都可能变化。
- **MCP。** 对于协商确定的同一协议版本，SDK 会保留工具可见性检查、读取结果映射和宿主对审批的控制权。操作成功时，响应会提供 `status` 和 `text`。宿主仍需验证调用方身份，并在提交变更时检查访问权限。请参阅 [TypeScript](reference/typescript-mcp.md) 和 [Python](reference/python-mcp.md) 的服务端契约。
