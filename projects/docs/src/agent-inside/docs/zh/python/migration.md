---
title: "从 0.2 升级到 0.3 · Python"
sourceRevision: 56beebfec7c37be80670d9930688a2250f96f34d7bbefcd3c596e1587a6c2478
---

从 0.2 升级前，请先[处理待完成的写入并安全切换存储](../guides/recovery.md#switch-traffic-safely)。

## 更新应用

升级 [agent-inside](README.md)，必要时同时安装 [MCP 可选依赖](mcp.md)。wheel 包已包含 Rust 运行时。

用 `@tool()` 装饰带类型的查询函数。保留文档字符串和返回类型注解。将装饰后的函数传给 `Agent(model, tools=[...])`。追问时使用 `agent.thread()`。

为 MCP 显式设置 `enabled`。在业务服务中重新核对权限。切换签发方前，请停用旧令牌端点，撤销过时的授权和令牌。新资源必须重新授权。

## 保留 Chat Completions 端点

保留端点 URL、API 密钥和模型 ID。首次运行对话之前，请替换旧连接。

用 `agent-inside` 和 `openai` 替换 `agent-inside[chat]` 可选依赖。用 `agent_inside.providers` 中的 `create_openai` 替换 `openai_compatible`。通过 `base_url` 和 `api_key` 配置 `AsyncOpenAI` 客户端，然后将 `create_openai(client)(model_id)` 作为[模型](models.md)传入。

## 迁移需要审批的写入

在 `tools` 中同时注册变更和读取工具。每项变更操作都需要预览和回执查询（`reconcile`）。为智能体提供持久化的 `storage` 和契约 `version`。每次变更都必须明确获得[人工批准](../guides/approval.md)。

用 `tools` 和 `version` 替换 `actions` 和 `contract_version`。用持久化的线程替换每次运行时传入的 `operation` 和 `journal`。将 `context`、`revision`（原名 `expected_version`）和 `action_id` 设为仅限关键字传递的参数。用 `action_id` 防止重复写入并查找回执。

[重新打开线程](approval.md#from-a-question-to-a-confirmed-change)以确认或恢复变更。切勿将 0.2 版的决定重放到 0.3 版的操作上。

## 其他变更

| 以往的用法 | 0.3 版的用法 |
| --- | --- |
| 模型选择与独立审核服务 | 默认使用一个模型。用 `reviewer` 覆盖审核配置。若需专门的文本审核模型，请使用 `provider.decision_model(id)`。参见[模型](models.md#choose-a-separate-reviewer)。 |
| 聊天与恢复分别使用 HTTP 处理程序 | 使用[同一个需要身份验证的端点](../guides/http.md)处理提问、决定和恢复请求。 |
| 单独管理身份验证或个人令牌存储 | 复用宿主已验证的身份或现有 OAuth 签发方。无需管理令牌。 |
| 带类型的回复和附件 | 每轮传入[文件和输出模式](inputs.md#send-an-image)。在应用中设置上传限制。 |
| 长时间持续的对话 | [线程](agent.md#agentthread)保留有限的近期对话，不自动生成摘要。 |
| 自动拆分结果 | 业务服务每次返回一页，并在工具中声明游标。 |
| 跟踪 | 使用 `on_progress` 和报告的 token 用量。不内置导出器。 |

更早的集成方式请参见 [0.2.0 源码](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)。
