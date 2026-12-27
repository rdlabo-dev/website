---
title: "模型 API 参考（Python）"
sourceRevision: 997297cad9ab68166e3967da1a7654dbfe1f17a5f98f67250b987864f9f18b86
---

## `model` 接受的参数

先在 `Agent()` 中使用一个[语言模型](python-model-providers.md)。只有一个模型时，所有请求都由它直接处理，无需调用模型进行分类。此配置下请省略 `router`。

| 参数 | 接受的值 |
| --- | --- |
| `model` | 传入含 `generate` 方法的对象。要启用[路由](#route-questions-by-difficulty)，请传入字典，为 `routine`、`reasoning` 和 `advanced` 各指定一个模型。 |
| `router` | 仅在三级配置下可选。传入一个语言模型，为每个新问题分类。默认为 `routine`。 |

## 按难度路由问题

| 层级 | 请求示例 |
| --- | --- |
| `routine` | “餐厅几点开门？” |
| `reasoning` | “算上服务费，六人用餐选哪个套餐更便宜？” |
| `advanced` | “请用 300 美元的预算为六位客人规划三顿晚餐，考虑过敏情况和营业时间。” |

参阅[路由示例](../python/agent.md#route-questions-by-difficulty)，了解如何配置提供商并使用多个工具进行查询。

### SDK 如何选择模型

1. 路由模型接收当前问题和分类指令。SDK 不会提供先前的消息、应用指令、工具、附件或屏幕数据。像“那明天呢？”这样的追问可能缺少分类所需的上下文。
2. 路由模型返回层级和置信度。如果分类结果无效，或选择了 `routine` 但置信度低于 80%，则改用 `reasoning`。
3. 选中的模型接收[已授权的上下文](context.md)，提议工具调用并撰写答复。查询成功后沿用当前层级。纠正时可能上调一级，最高为 `advanced`。

每个问题都会增加一次分类请求，包括已保存线程中的追问。这次请求计入 [token 预算](../python/agent.md#set-a-token-budget)。批准、拒绝和恢复会跳过分类。即使指定了独立的路由模型，仍由 `routine` 模型负责压缩对话。

## 从模型审核机制迁移

移除 `reviewer` 参数以及对 `decision()` 或 `decision_model()` 的所有调用。自定义模型只需实现 [`generate`](python-model-providers.md#implement-generate)。即使过去默认使用自定义模型的 `review()` 方法检查提案和操作完成声明，SDK 现在也不会再调用该方法。`router` 仅用于在生成前选择层级。

移除对 `review` 进度阶段、`tool.review`、`answer.review` 和 `verdict` 的处理逻辑。

检查所有设置了 `preview=False` 的调用。这些变更会直接执行，不再经过模型复核或人工确认。只有在这种情况下宿主仍能安全授权的操作，才应保留即时执行功能。

即使用户要求预订四人桌，六人也可能通过输入验证。请在[审批时](../python/approval.md#request-approval-in-chat)准确展示变更对象和条件。执行时重新检查权限和业务规则，并通过服务回执确认变更。
