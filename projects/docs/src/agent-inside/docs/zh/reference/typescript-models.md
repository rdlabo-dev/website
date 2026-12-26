---
title: "模型 API 参考（TypeScript）"
sourceRevision: 9dc2214d11ac9e21215bb297338143c23e4f77cca831efbe34af701f5c5d9abf
---

## `model` 接受的参数

将提供商返回的模型作为 `model` 传给 `createAgent()`。例如，在 `openai('gpt-4.1')` 中，`openai()` 函数接收模型名。智能体调用返回对象的 `doGenerate()`。

| 属性 | 接受的类型 |
| --- | --- |
| `model` | `LanguageModelV4`（来自 `@ai-sdk/provider`）或 `Pick<LanguageModelV4, 'doGenerate'>` 的实现。两者均可包含 `reviewer?: DecisionProvider`。使用[路由](#route-questions-by-difficulty)时，为 `{ routine, reasoning, advanced }` 中的每个键指定一个模型。 |
| `reviewer` | 语言模型、AI SDK 的 `Experimental_DecisionModelV4` 或 [`DecisionProvider`](typescript-model-providers.md#custom-decision-providers) 函数（来自 `@agent-inside/core`）。 |

- [模型提供商和支持的功能](typescript-model-providers.md)
- [文件和带类型的答复](../typescript/agent.md#attach-images-and-pdfs)
- [请求上下文](context.md)

## 按难度路由问题

将 `model` 设为包含三个模型的对象 `{ routine, reasoning, advanced }`。每个值接受[与单个模型相同的类型](#what-model-accepts)。

| 级别 | 用途 |
| --- | --- |
| `routine` | 分类与简单查询 |
| `reasoning` | 基于多个结果作出决策 |
| `advanced` | 有多项约束的规划 |

### SDK 如何选择模型

配置三个级别后，SDK 会为每个新问题额外调用一次 `routine`，这会消耗时间和 token 预算。分类仅使用问题文本，因此可能遗漏先前消息、文件、工具或应用指令中的细节。

若分类器返回无效结果，或选择 `routine` 但置信度低于 80%，SDK 将使用 `reasoning`。

选中的模型提议调用并撰写答复。查询成功后沿用当前模型。若提案需要修正，下次尝试会升一级，最高为 `advanced`。每个新问题都会重新选择，即使在同一线程中也是如此。批准、拒绝和恢复均跳过分类。

## 选择审核器

### 审核器选择顺序

使用三级配置时，下列 `model` 指 `routine`。它也负责压缩历史记录。轮次中切换级别不会改变审核器。

1. 优先使用显式传入的 `reviewer`（传给 `createAgent`）。
2. 否则，如果提供商提供 `model.reviewer`（如 `workersProvider`），SDK 会使用它。
3. 否则，`model` 自行审核提案。

SDK 在创建智能体时选择审核器。若审核器未能返回有效判定，SDK 将停止本轮，不切换审核器。

### 替换 `reviewer`

省略 `reviewer` 即使用默认值。如需替换，请选择以下选项之一。

| 审核选项 | `reviewer` 的值 | 提案评估方式 |
| --- | --- | --- |
| 其他语言模型 | `google('gemini-2.5-flash')` | 模型读取审核指令并返回判定。 |
| 决策模型 | `google.decisionModel('gemini-decision-2')` | Decisions 端点选择 SDK 提供的一个选项。 |
| 自定义决策服务 | `DecisionProvider` 函数 | 适配器将服务响应映射为 SDK 评判标准中的一个选项。 |

对于包含附件且有可用工具的请求，请选择支持相应文件格式的语言模型。若决策模型仅支持文本，SDK 会在生成提案或答复前拒绝请求。使用三级配置时，可能已经产生分类费用。

### 审核器检查的内容

- 对于工具调用，审核器可以拒绝不当参数，例如用户要求四人却传入六人。SDK 会跳过调用并要求模型修正提案或请求澄清。同一查询只允许额外审核一次。若模型未重新查询就重复被拒绝的变更，SDK 会提示模型请用户澄清或解释仍不明确的内容。
- 有可执行变更的工具时，审核器还会检查生成的答复是否虚称变更成功。它可以在本轮剩余预算内要求修正。没有此类工具时，SDK 跳过这项检查。

审核消耗本轮预算。审核器可看到参数说明。如果查询涉及多个工具，还可看到其他已授权查询的名称和字段。审核通过不能代替变更所需的[用户审批](../typescript/approval.md)。


[决策端点和提供商设置](typescript-model-providers.md#decision-endpoint-support)
