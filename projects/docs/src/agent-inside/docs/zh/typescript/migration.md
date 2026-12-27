---
title: "迁移指南（TypeScript）"
sourceRevision: 9cee3ee919ad0afc51f7d108550ca43ef64d92b59bd4ae7758b5d9a4c209b1e5
---

**从带有模型审核机制的版本升级？** 请[移除审核器配置](../reference/typescript-models.md#migrate-from-model-review)，并检查应用如何确认变更。配置三个模型层级时，可以使用独立的 `router` 为问题分类。

升级 SDK 或更改工具契约前，请查看待处理操作和存储的[通用迁移步骤](../migration.md#switch-environments-safely)。本指南按起始版本介绍 TypeScript 代码和数据格式的变化。

从应用目录检查已安装的版本。

```sh
npm ls @agent-inside/core @agent-inside/mcp
```

从表中已安装的版本开始往下看。例如，使用 0.5.0 时先更新发送决定的方式，再检查 0.6.x 的存储和恢复变化。

| 已安装版本 | 主要变更 | 检查事项 |
| --- | --- | --- |
| [0.2](#migrate-from-02-to-03) | 工具注册与审批 | 旧审批绝不用于新提案 |
| [0.3.0](#changes-since-030) | 操作标识 | 部署后仍能识别已保存的操作 |
| [0.4.0](#migrate-from-040) | 继续和恢复对话 | 可通过线程 ID 重新打开原对话 |
| [0.5.0](#migrate-from-050) | 发送决定和错误处理 | 发送用户看到的提案 ID |
| [0.6.x](#migrate-from-06x) | 存储与历史记录 | 新旧存储分开，恢复对话时最后一条答复只显示一次 |
| [0.7.x](#migrate-from-07x) | 操作检查和实时进度 | 验证审批和过期修订版本的处理方式，然后等待最终结果 |

查看所用版本的变更后，[更新应用](#update-your-app)并用测试预订[验证迁移](#verify-the-migration)。

## 从 0.7.x 迁移

对于操作，请[同时检查 `actionId` 和获批修订版本](../migration.md#check-approval-separately-from-the-operation-id)，[在基于过期版本写入前抛出 `VersionConflictError`](../migration.md#report-a-stale-revision-before-writing)，并[用字符串表示大整数 ID](../migration.md#preserve-numeric-action-inputs)。

如果只需最终结果，请继续使用 `agent.run()`。SDK 不再接受 `onProgress`。要显示进度，请[遍历 `agent.stream()` 的事件](agent.md#track-the-agent-loop)并等待 `streamed.result` 以获取同一轮的结果。

对于 [HTTP 事件流](../reference/http.md#streaming)，请从每个 `progress` 事件的 JSON 对象中读取 `stage` 和可选的 `description`。在所有服务器升级完成之前，也应接受直接用字符串表示的阶段。新增的 `tool` 和 `preview` 阶段分别表示选择工具和准备提案。仅显示最终答复的客户端可以忽略 `text` 和 `reset`。

显示 `agent.restore()` 返回的历史时，直接读取每条消息的 `role` 和 `content`。其余字段可能含任意 JSON 值，也可能不存在。如果代码预期类型为 `Record<string, string>[]`，请使用 `history.map(({ role, content }) => ({ role, content }))`。对于测试数据，请将 `Restored['history'][number]` 用作消息类型。

不支持流式传输的模型应只实现 `doGenerate`。如果 `doStream` 抛出异常，SDK 将结束本轮，不会再发送请求。

现在，即使问题和答复超出历史记录上限，`restore()` 仍会在 `output` 中返回最近一次已完成的答复。保存结构化答复时，SDK 会将其格式记录在线程的不透明状态中。保存结构化答复前，请升级所有读取该存储的组件。旧版 SDK 可能拒绝加载这些线程。

## 从 0.6.x 迁移

### 使用线程 ID 继续对话

移除应用传给 `agent.run()` 的问答对。SDK 现在只从已保存的线程读取对话历史。

- 要[继续对话](agent.md#run-the-agent)，从首轮开始传入 `storage`。每次追问都传入返回的 `threadId` 和相同的存储。
- 对于屏幕上选定的人数等[临时信息](agent.md#give-the-model-information-from-your-app)，在需要它的轮次传入 `ephemeral`。

SDK 不导入其他聊天服务的对话记录。请在应用中保留这些消息，并为后续交流创建新线程。

### 分开存放新旧快照

当前 SDK 无法读取 0.6.x 快照，即使没有摘要。在新环境中重建升级前的提案可能重复修改同一预订。请用旧 SDK 和原存储核实原操作。

### 更新自定义存储

[`ThreadStorage` 接口](../reference/typescript-storage.md#load-and-save)现有两个异步方法 `load` 和 `save`。内置适配器已实现两者。

| 0.6.1 中的行为 | 变化 |
| --- | --- |
| `withLock` | SDK 不再调用此方法。请在 `save` 中处理并发更新。 |
| `load(key)` 以字符串形式返回现有线程 | `load(id)` 返回 `Thread`，不存在时返回 `undefined`。 |
| `save(key, data)` 替换字符串 | `save(id, thread, added)` 检查版本并原子提交下一版本。 |
| SDK 默认给键添加前缀 | 自定义存储收到原始线程 ID。请在适配器中将访问权限限定为获授权的用户和资源。 |

在 0.6.0 中，SDK 将原始 ID 传给同一基于字符串的适配器。

版本为 0 时，仅在线程不存在时创建。其他版本必须匹配。提交 `version + 1`，成功返回 `true`。仅在冲突时返回 `false`。存储失败应引发异常。

### 检查恢复结果

重新打开预订界面，确认最后一条答复仅显示一次。恢复的最新答复可能已是历史记录中的最后一条消息。

| 恢复方式 | 显示内容 |
| --- | --- |
| `agent.restore()` | 根据 `history` 显示对话。没有当前结果时，`status` 为 `null`。 |
| 变更操作的 `restore()` 方法 | 有效线程无当前操作时返回 `null`。 |
| [HTTP 恢复](../reference/http.md#requests) | JSON 和 SSE 都包含历史记录。请检查权限和可能保留历史的缓存及日志。 |

[长对话](../reference/context.md#long-conversations)可能需要额外调用模型以压缩历史记录。

## 从 0.5.0 迁移

### 处理停止的轮次

| 接口 | 如何处理停止 |
| --- | --- |
| TypeScript | 捕获 [`AgentError`](../reference/errors.md#when-a-turn-stops) 并检查 `reason` 和 `limitReason` |
| HTTP JSON | 读取 `error`，取代先前预期的 `failed` 或空 500 响应 |
| SSE | 从 `error` 事件读取原因 |

[HTTP 状态码](../reference/http.md#http-status-codes)对 `max_steps` 和 `limit` 从 429 改为 422。请移除这些情况下的自动退避重试。对于 `max_steps`，缩小问题范围。对于 `limit`，检查是否存在 `limitReason`，再核对输入大小或 token 预算。

### 随操作 ID 发送决定

将用户看到的提案 ID 和用户决定放在不同字段发送。若价格变化产生新提案，请展示它并针对该 ID 重新征求决定。

| 决定 | 原格式 | 当前格式 |
| --- | --- | --- |
| 批准 | `{ approve: id }` | `{ actionId: id, action: 'approve' }` |
| 拒绝 | `{ reject: id }` | `{ actionId: id, action: 'reject' }` |

调用 `agent.run()` 或变更操作函数时，将 `context` 和 `storage` 放在同一对象中。将存储限定为用户和预订。

### 同时更新 HTTP 客户端与服务器

在同一次部署中更新 [HTTP 端点](../examples/http.md)的两端。在请求体中发送 `actionId` 和 `action`。旧格式的决定返回 HTTP 400。MCP 宿主回调仍返回布尔值。

## 从 0.4.0 迁移

### 用智能体调用替换线程方法

将 `agent.thread()` 替换为[智能体调用](agent.md#run-the-agent)。创建智能体时移除 `storage`，每次调用（包括 `handle`）传入限定为已验证用户和资源的存储。仅在未注册变更操作且只查询一次时可省略 `storage`。注册变更操作后，包括查询在内的所有调用都需要存储。即使仅在内存中继续对话，也要传入存储并保留返回的 `threadId`。

| v0.4.0 | 当前 SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

使用 MCP 时，同时更新 `@agent-inside/core` 和 `@agent-inside/mcp`。

- 将 `invoke()` 替换为[直接调用工具](README.md#1-call-the-tool-directly)。
- 原来使用 `allowed()` 控制可见性时，改为复用传给 `enabled` 的谓词。无需运行工具即可决定显示内容。
- `run()`、`handle()` 和 `restore()` 方法遇到未知属性时会抛出异常。将 `token_budget` 替换为 `tokenBudget`，将 `approvalTimeout` 替换为 `approvalTimeoutMs`。

### 检查已保存的 ID 和 HTTP 请求

追问时使用 SDK 生成的 UUID。无法沿用自定义线程 ID。开始对话时省略线程 ID，记录返回的 UUID 与应用 ID 的映射。旧 ID 对应的回执请在旧环境中获取。

将操作 ID 视为不透明字符串，目前长 76 个字符。用文本列存储幂等键和回执 ID，并检查下游长度限制。修改审批超时前，升级所有能恢复线程的工作进程。旧运行时可能拒绝有效期字段。

对于 [HTTP](../examples/http.md)，将三字段决策替换为 `actionId` 和 `action`。读取 `status` 和 `output` 并处理 SSE 的 `error` 事件。在轮次日志过滤器中将 `resume` 替换为 `approve` 和 `reject`。

## 更新应用

检查应用中所有使用旧 API 的位置。

### 处理结果和故障

将 `finishReason` 和 `actionStatus` 替换为 [`result.status`](../reference/typescript-agent.md#async-agentrun)。答复返回 `completed`，写入完成返回 `executed`，提案被拒绝返回 `rejected`。从 `output` 读取文本、带类型的答复和公开确认消息。

在[轮次日志](../reference/logging.md)中查看 token 数量。将 `outcome_unknown` 作为结果处理，重试写入前检查原服务。

### 直接调用变更操作

智能体现在必须使用模型。将按名称选择操作的表单提案替换为[从表单直接调用](approval.md#request-approval-in-a-form)。MCP 审批回调直接接收待处理结果和可信上下文。请提供限定为调用者的存储工厂。

函数调用、表单和 MCP 各自以稳定的工具 ID 存储单个变更操作。要[通过操作恢复新的 MCP 提案](../examples/typescript-mcp.md#recover-a-missed-response)，请传入服务器版本。

### 将报价与审批分开

将 `previewInChat` 替换为 `preview`。对于价格问题，注册一个复用计价逻辑、只返回公开字段的查询。单独检查其访问权限。仅在客户端需要时才向 MCP 注册。

将询价视为普通查询。只有在服务返回回执后，才能将变更显示为已保存。

检查已保存线程中的授权工具名称。要保留该列表，请使用相同权限将查询注册为 `preview_<name>`。操作含义不变时，保留工具 ID 和契约版本。

### 读取待审批提案

在首次请求和条款变化时检查 `result.status === 'pending'`。SDK 移除了结束原因 `interrupted` 以及 `result.interrupt` 和 `result.preview`。直接从结果读取 `toolId`、`summary`、`changes`、`warnings` 和 `expiresAt`，然后[显示提案并征求决定](approval.md#request-approval-in-chat)。

更新 [JSON 和 SSE 客户端](../reference/http.md#pending-approval)以及日志过滤器以处理 `pending`。HTTP 使用顶层 camelCase 字段。

### 在应用中处理错误

从工具定义和日志过滤器移除 `reconcile`。在调用变更操作或 `agent.run()` 的代码中捕获查询、预览、审批检查和写入的异常。批准前保存线程 ID 和 `actionId`。

对于兼容快照，请用原工具注册配置恢复聊天回执。若仅保存了写入执行权声明，`restore()` 会直接返回 `outcome_unknown`，不查询服务。提出其他变更前，请[核实原操作](../reference/errors.md#when-the-outcome-is-unknown)。SDK 不会重试写入。

### 迁移直接预览

变更操作默认要求审批。向函数或智能体传入限定范围的 `storage`。仅当应用允许立即执行时，才可在可信宿主代码中设置 `preview: false`。立即调用函数会返回已验证的业务结果，不保存到线程。

丢弃尚未使用的哈希值。[调用函数](approval.md#test-what-happens-when-the-price-changes)显示新提案。通过相同渠道发送显示的 `actionId`。若条款变化，重新征求决定。

## 0.3.0 以来的变更

### 跨部署识别变更操作

给每个使用 `preview` 的变更操作指定稳定的 `id`，例如 `id: 'booking.update'`。查询可省略它。在智能体或 MCP 服务器内 ID 必须唯一。保留原工具名称。

若已保存的提案或已声明执行权的写入缺少原工具 ID，当前 SDK 会引发异常，若配置了日志记录器则记录 `thread_conflict`。

### 检查输入验证

检查智能体和 MCP 变更操作的模式转换。即使此前返回类实例，现在也应返回普通 JSON 数据。

## 从 0.2 迁移到 0.3

本节从 0.3 引入的变化开始，介绍如何将 0.2 代码迁移到当前 SDK。[其他变更列表](#other-changes)描述 0.3 发布时的行为。

### 更新应用程序

同时更新[核心 SDK](README.md) 和使用的 [MCP 及身份验证包](../examples/typescript-mcp.md)。已发布的 SDK 包含 Rust 运行时。

从查询中移除 `kind: ToolKind.Read`，为公开结果指定 `outputSchema`。让 TypeScript 推断工具映射，以检查变更操作参数和存储要求。在 NestJS 中，将 [HTTP 处理程序](../examples/http.md)挂载到现有的已认证路由。

使用 MCP 时，显式设置 `enabled` 并在业务服务中重新检查权限。切换签发方前，停用旧令牌端点，撤销不再使用的授权和令牌。为新资源重新取得授权。

### 迁移模型路由

0.3 移除了自动路由。当前 SDK 中，将[三个模型](agent.md#route-questions-by-difficulty)传给 `model` 即可逐个路由问题。
指定 `router` 即可选择独立的分类模型。

### 保留 Chat Completions 端点

复用 URL、API 密钥和模型 ID。开始对话前更新连接设置。

替换 `openAICompatible`（来自 `@agent-inside/core/provider`）。导入 `createOpenAI`（来自 `@ai-sdk/openai`），将 `createOpenAI({ baseURL, apiKey }).chat(id)` 作为[模型](agent.md#choose-a-model-for-the-task)传入。

### 迁移需要审批的写入

在 `tools` 中同时注册变更和查询。每个智能体变更操作都需要预览。为智能体设置契约版本 `version`，每次调用都传入持久化存储 `storage`。请取得明确的[用户批准](approval.md)。

移除 `kind: ToolKind.Action` 和 `approval`。当 `result.status === 'pending'` 时，使用 `result.actionId` 提交决定。执行时将 `idempotencyKey` 替换为 `actionId`，提交时将 `expectedVersion` 替换为 `revision`。

[重新打开线程](approval.md#recover-when-no-response-arrives-after-approval)以核实或恢复变更。切勿将 0.2 的决定用于 0.3 的变更操作。

### 其他变更

| 原有行为 | 0.3 的行为 |
| --- | --- |
| 聊天与恢复使用不同的 HTTP 处理程序 | [单个经过身份验证的端点](../examples/http.md)处理问题、决定和恢复。 |
| 单独验证或存储个人令牌 | 复用宿主已验证的身份或现有 OAuth 签发方，无需单独管理令牌。 |
| 带类型的答复和附件 | 每轮传入[文件和输出模式](agent.md#attach-images-and-pdfs)，由应用限制上传。 |
| 长对话 | [线程](storage.md#choose-a-storage-format)只保留有限的近期对话，不自动生成摘要。 |
| 结果自动分页 | 业务服务每次返回一页，在工具中声明游标。 |
| 专用跟踪包 | 使用进度事件和已报告的 token 数量。未内置导出器。 |
| 框架和部署示例 | 参阅 [无服务器 NestJS](../../examples/typescript/serverless-nestjs/)，以及[测试](../../test)和 [Playground](../../playground) 中可运行的服务、HTTP、SQL 和 MCP 示例。 |

旧版集成请参阅 [0.2.0 源码](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)。

## 验证迁移

切换生产流量前，使用测试预订验证以下操作。

1. [查询余位](tools.md#1-test-without-a-model)。四人应返回 19:00 和 20:00，六人只返回 20:00。
2. [重新打开对话](agent.md#retrieve-a-conversation)。同一用户应按顺序看到问题和答复，其他用户应无权访问。
3. [在审批前更改价格](approval.md#ask-again-when-the-price-changes)。批准 $200 的提案后预订应保持不变。批准新的 $220 提案应恰好更新一次。
4. [模拟提交变更后答复丢失](approval.md#recover-when-no-response-arrives-after-approval)。不重发变更，核实原结果。
