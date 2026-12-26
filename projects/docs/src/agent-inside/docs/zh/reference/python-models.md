---
title: "模型 API 参考（Python）"
sourceRevision: b256a45aec48b802c48c9cd8acaee6f53fe22fdff0e1c1007166a113ca934b61
---

## `model` 接受的参数

传入 `create_openai(client)("gpt-4.1")` 返回的对象。字符串用于选择提供商的模型。智能体会调用所得对象的方法。

| 参数 | Python 类型注解 | 所需行为 |
| --- | --- | --- |
| `model` | `object` | 提供 `generate` 以生成提案和答复。若同一对象还负责审核，则另需提供 `review`。启用[路由](#route-questions-by-difficulty)时传入字典，为 `routine`、`reasoning` 和 `advanced` 各指定一个模型。 |
| `reviewer` | `Any` | 提供 `review`。可通过聊天适配器、决策适配器或[自定义实现](python-model-providers.md#custom-providers)提供。 |

- [模型提供商和支持的功能](python-model-providers.md)
- [文件和带类型的答复](../python/agent.md#attach-images-and-pdfs)
- [请求上下文](context.md)

## 按难度路由问题

| 级别 | 请求示例 |
| --- | --- |
| `routine` | “餐厅几点开门？” |
| `reasoning` | “算上服务费，六人用餐选哪个套餐更便宜？” |
| `advanced` | “请用 300 美元的预算为六位客人规划三顿晚餐，考虑过敏情况和营业时间。” |

### SDK 如何选择模型

配置三个级别后，SDK 会为每个新问题额外调用一次 `routine`，这会消耗时间和 token 预算。分类仅使用问题文本，因此可能遗漏先前消息、文件、工具或应用指令中的细节。

若分类器返回无效结果，或选择 `routine` 但置信度低于 80%，SDK 将使用 `reasoning`。

选中的模型提议调用并撰写答复。查询成功后沿用当前模型。若提案需要修正，下次尝试会升一级，最高为 `advanced`。每个新问题都会重新选择，即使在同一线程中也是如此。批准、拒绝和恢复均跳过分类。

## 选择审核器

### 审核器选择顺序

使用三级配置时，下列 `model` 指 `routine`。它也负责压缩历史记录。轮次中切换级别不会改变审核器。

1. 若将 `reviewer` 传给 `Agent`，SDK 会调用其 `review` 方法。
2. 否则，SDK 调用 `model.review`。

SDK 在创建智能体时选择审核器。若审核器未能返回有效判定，SDK 将停止本轮，不切换审核器。

### 替换 `reviewer`

省略 `reviewer` 即使用默认值。如需替换，请选择以下选项之一。

| 审核选项 | `reviewer` 的值 | 提案评估方式 |
| --- | --- | --- |
| 其他语言模型 | `google("gemini-2.5-flash")` | 模型读取审核指令并返回判定。 |
| 决策模型 | `google.decision_model("gemini-decision-2")` | Decisions 端点选择 SDK 提供的一个选项。 |

对于包含附件且有可用工具的请求，请选择支持相应文件格式的语言模型。若决策模型仅支持文本，SDK 会在生成提案或答复前拒绝请求。使用三级配置时，可能已经产生分类费用。

### 审核器检查的内容

- 对于工具调用，审核器可以拒绝不当参数，例如用户要求四人却传入六人。SDK 会跳过调用并要求模型修正提案或请求澄清。
- 有可执行变更的工具时，审核器还会检查生成的答复是否虚称变更成功。它可以在本轮剩余预算内要求修正。没有此类工具时，SDK 跳过这项检查。

审核消耗本轮预算。审核器可看到参数说明。如果查询涉及多个工具，还可看到其他已授权查询的名称和字段。审核通过不能代替变更所需的[用户审批](../python/approval.md)。


[决策端点和提供商设置](python-model-providers.md#decision-endpoint-support)
