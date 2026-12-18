---
title: "开发背景"
sourceRevision: 9904b2554d45c673bf37dd9da7ff4d58edbbab034a82cd9acd251ebe10ad4150
---

餐厅经理问：“明晚七点还有四人桌吗？”应用已经能查询空位，知道经理在哪家餐厅工作、如何划分营业日以及哪些桌子可用。

难点在于决定**何时调用这个函数**。模型给出的日期可能格式正确，却不是用户说的那一天。模式只能检查日期格式，审核器可以指出日期不符。只有预订服务才能实时检查空位和经理当前的权限。

当经理说“就订这桌”时，还需要再做一次判断。如果经理查看预览期间桌位已被订走，服务必须拒绝基于过期信息的写入。确认只记录用户同意了什么，不能替用户保留桌位。参见[如何确认带版本的操作](typescript/confirmation.md)。

[AI SDK 的 ToolLoopAgent](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) 支持逐步控制，[Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview) 支持上下文摘要。我们借鉴了 [Codex 的对话循环](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/session/turn.rs)和[历史记录管理器](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/context_manager/history.rs)的设计，将单轮执行与持久化的对话分开处理。具体比较见 [TypeScript 设计说明](../sdk/typescript/core/src/codex.md)。

## 共享预订操作

假设聊天使用 AI SDK，而 HTTP 使用官方 MCP SDK。一条新规则允许顾客通过 MCP 询价，但必须在应用内确认预订变更。

| 任务 | 分别注册 | 使用 Agent Inside |
| --- | --- | --- |
| 报价 | 两处注册都要接入同一个报价函数和输入模式。 | 为[同一个操作](typescript/tools.md#ask-what-would-change)添加预览权限。两个适配器都会公开 `preview_update`。 |
| 限制访问 | 在聊天、MCP 工具发现和直接调用时分别应用策略。 | 将同一目录传给两个适配器，根据登录信息或令牌确定每个调用者的权限。 |
| 在聊天中确认 | 保存拟议变更，审批时与当前条件进行比较。 | 提供支持加锁的线程存储。智能体保存命令，如果预览发生变化，就会要求用户重新决定。 |
| 保存预订 | 在服务端检查归属、版本和幂等性。 | 保留相同的检查。操作会收到已批准的版本和幂等键。 |

如果现有集成已集中执行这些检查，节省的工作量可能很小。也可以[只提供 MCP 服务](../sdk/typescript/mcp/README.md#connect-a-route)，无需运行智能体。对于聊天，请[衡量额外决策的开销](../eval/README.md#compare-with-ai-sdk)，并与应用的延迟和成本上限比较。

## 执行边界

智能体定义可用操作和模型提供商。一次运行对应执行某条命令的一次尝试。线程将同一授权对话的多次运行关联起来。单次独立运行使用同样的策略、执行循环和计量方式，但不读取或保存聊天历史。每次运行都会返回一个 `RunResult`。

| 边界 | 契约 |
| --- | --- |
| 宿主 → 工具 | 针对每次请求确定可信身份和服务。执行操作时检查业务规则。 |
| 聊天和 MCP → 工具 | 共用验证、权限、审批和公开结果的字段筛选逻辑。MCP 客户端自行控制循环。 |
| 线程 → 运行 | 按所有者加锁，再确定当前访问权限。持久化证据和回执，不保存服务对象或授权信息。 |
| 运行 → 模型提供商 | 路由前检查模型能力。执行策略不应依赖传输层或提供商的具体实现。 |
| 运行 → 用量 | 即使操作取消、保存失败或流已关闭，也只结算一次。观察者既不能授权操作，也不负责结算费用。 |
| 运行 → 传输层 | 显式选择对外返回的字段。将提示词、参数和执行 ID 保留在服务端。 |

检查点标识原始操作。每次新尝试都有独立的观测 ID，只对新增工作计量。恢复时重新检查所有权、执行版本和计费范围。遇到结果不确定的写入，必须先对账再继续。即使 HTTP 响应头已经发出，执行生命周期也要持续到数据持久化并释放锁为止。

参见[恢复](typescript/execution.md)、[用量](typescript/usage.md)和[分发测试](../test/README.md)。运行时应依赖操作和提供商的契约。SDK 绑定、模式转换和遥测导出应放在系统边界处理。当前的[对等依赖表](typescript/api.md#compatibility-before-10)列出了已安装的依赖项。

## 跨轮次处理预订

| 场景 | 助手应如何处理 |
| --- | --- |
| 用户问“晚上七点有四人桌吗？”，没说日期 | 询问日期，然后等待回复。问清缺失的信息就是成功完成一轮对话。 |
| 用户答“明天” | 保留时间和人数，实时查询明天的空位。 |
| 模型提议查询今天 | 调用工具前修正日期，保持当前模型层级。 |
| 已授权的数据源能提供缺失的信息 | 读取该数据源，并保留已有证据。 |
| 顾客问明天的空位，但餐厅只提供今晚的数据 | 解释无法查询明天的空位，不要推断餐厅已订满。 |
| 模型根据正确的查询结果算出了错误的答案 | 使用已有结果重新计算。能力更强的模型可能有所帮助。 |
| 审核不可用，或没有新证据却反复提交已拒绝的参数 | 在调度前停止，并对已完成的工作计量。 |

托管助手保留完整对话的精简索引，同时在单独的近期窗口中保留最新几轮的原文。较早的对话由经过审核的检查点覆盖。检查点与近期窗口之间的消息仍然可用。过去的查询结果只是当时的快照，使用前应再次检查当前空位。

## 单轮对话的执行循环

一次对话运行产生一个 **对话轮次**。回答模型的每次采样都是一个 **步骤**。直接连接时，主连接负责分类。若配置了独立的 `reviewer`，则由它审核提案，否则主连接也负责审核。若实际只使用一个模型、未显式设置分类器且没有额外的路由问题，[内置的直接连接](typescript/providers/chat-completions.md#choose-a-reviewer) 可以跳过难度分类，但仍会审核拟议回答。基于模型的检查会消耗 token，不占用生成步数。

[Rust 驱动程序](../runtime/src/driver.rs)控制本轮的执行流程，[TypeScript 绑定](../sdk/typescript/core/src/loop/turn.ts)负责调用模型、验证器和工具。下图展示应用内聊天使用本地工具时的流程。MCP 客户端自行控制循环。在两种情况下，应用都负责执行访问控制和人工审批。

```mermaid
flowchart TD
  A["Restore recent history and bounded evidence"] --> B["Classify if needed"]
  B --> S["Select an eligible model"]
  S --> C["Sample at the current tier"]
  C --> D{"Proposal"}
  D -->|Tool calls| E{"One valid offered call or an allowed batch of reads?"}
  E -->|No| X["Record rejection"]
  E -->|Yes| F{"Did review accept every call?"}
  F -->|No| X
  F -->|Yes| G["Check access and apply the confirmation policy"]
  G -->|Rejected| X
  G -->|Reads including previews| H["Feed back results in proposal order"]
  G -->|Action or proposal| T["Return the host reply, status or confirmation request"]
  D -->|Answer| I{"Does the answer pass review?"}
  I -->|Yes| R["Return reply, history and usage"]
  I -->|No| X
  X --> J{"What needs repair?"}
  J -->|Missing detail or limitation| Q["Restrict the next proposal to a question or explanation"]
  J -->|Same lookup rejected twice or only one lookup step left| Q
  J -->|Arguments or lookup| P["Repair within authorized scope at the same tier"]
  J -->|Invalid output or faulty reasoning| M["Promote if a higher tier is available"]
  J -->|Missing review or repeated rejected arguments| L
  H --> K{"Step remaining?"}
  Q --> K
  P --> K
  M --> K
  K -->|Yes| C
  K -->|No| L["Return fallback and usage"]
  D -->|Unavailable| L
```

- **条件允许时，从较低成本的模型开始。** 默认情况下，分类置信度至少达到 0.8 才能选择常规层。若判定不确定或缺失，最低使用推理层。显式指定高级层的判定优先。为了识别追问，分类器会收到最近的文本（最多六条消息，每条最多 512 个 UTF-16 代码单元）。仅凭措辞不会强制选择某个层级。可选的 `reasoningSignal(question, hasPriorContext)` 可以设定应用特有的最低层级。
- **先检查再执行。** 默认一次只允许一个本地调用。使用[并行读取](typescript/execution.md#parallel-reads)时，运行时会先验证整个批次，逐项审核每个读取操作，再开始执行。混合读写的批次会被拒绝。提供商可能已经执行了服务端工具，此时会重放其结果。
- **保留已有进展。** 成功读取、修正参数、发起新查询、澄清问题或解释限制时，保持当前层级。模型输出无效、误解任务、使用缺乏依据的事实或推理有误时，可以提升一个层级。`lookup` 判定可能要求在写入前再执行一次已获授权的读取。
- **每次生成都计入步数。** 托管的 AI SDK 路径默认允许四步。[包含多个读取操作及公开输出模式的只读目录](typescript/tools.md#reviewing-related-reads)允许五步。如果仍须查询却只剩一次生成机会，智能体会用这一步解释还缺少什么。审核器仍会检查这份解释。结构化计划默认允许两次提案，并为最终草稿留出空间。显式设置的 `maxSteps` 包含起草和修正。
- **出错时安全停止。** 缺少审核结果时，本轮以不可用状态结束。没有新证据却重复提交被拒绝的参数时，本轮结束，不调度工具。工具抛出异常也会结束本轮。返回 `undefined` 表示拒绝调用，因此必须在产生任何副作用之前返回。宿主必须对操作进行授权，并确保写入具有幂等性。

分类器接收问题、近期消息和指示是否已有上下文的标志。审核时会发送模型可见的消息（包括工具结果）以及提案。请只提供两个服务都有权接收的数据。工具的 `retain` 和 `references` 钩子只影响后续历史记录，不会对当前工具结果进行脱敏。

[开发指南](README.md)
