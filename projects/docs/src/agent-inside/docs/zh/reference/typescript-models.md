---
title: "模型 API 参考（TypeScript）"
sourceRevision: 8dfce31d2a931f1f1b81efec050641e297ca2d49eb8f06048fdd01976bace070
---

## `model` 接受的参数

先在 `createAgent()` 中使用一个[语言模型](typescript-model-providers.md)。只有一个模型时，所有请求都由它直接处理，无需调用模型进行分类。此配置下请省略 `router`。

| 属性 | 接受的值 |
| --- | --- |
| `model` | 传入 `@ai-sdk/provider` 中的 `LanguageModelV4` 或 `Pick<LanguageModelV4, 'doGenerate'>` 的实现。要启用[路由](#route-questions-by-difficulty)，请传入一个对象，为 `routine`、`reasoning` 和 `advanced` 各指定一个模型。 |
| `router` | 仅在三级配置下可选。传入一个语言模型，为每个新问题分类。默认为 `routine`。 |

流式传输时，如果模型实现了 `doStream`，SDK 就会使用该方法。只支持缓冲后一次性返回答复的模型应仅提供 `doGenerate`。流式请求失败后，本轮即告结束，不会再发送第二次请求。

## 按难度路由问题

| 层级 | 请求示例 |
| --- | --- |
| `routine` | “餐厅几点开门？” |
| `reasoning` | “算上服务费，六人用餐选哪个套餐更便宜？” |
| `advanced` | “请用 300 美元的预算为六位客人规划三顿晚餐，考虑过敏情况和营业时间。” |

参阅[路由示例](../typescript/agent.md#route-questions-by-difficulty)，了解如何配置提供商并使用多个工具进行查询。

### SDK 如何选择模型

1. 路由模型接收当前问题和分类指令。SDK 不会提供先前的消息、应用指令、工具、附件或屏幕数据。像“那明天呢？”这样的追问可能缺少分类所需的上下文。
2. 路由模型返回层级和置信度。如果分类结果无效，或选择了 `routine` 但置信度低于 80%，则改用 `reasoning`。
3. 选中的模型接收[已授权的上下文](context.md)，提议工具调用并撰写答复。查询成功后沿用当前层级。纠正时可能上调一级，最高为 `advanced`。

每个问题都会增加一次分类请求，包括已保存线程中的追问。这次请求计入 [token 预算](../typescript/agent.md#set-a-token-budget)。批准、拒绝和恢复会跳过分类。即使指定了独立的路由模型，仍由 `routine` 模型负责压缩对话。

## 从模型审核机制迁移

从智能体选项和模型中移除 `reviewer`。如果使用路由，请将决策适配器替换为[语言模型提供商](typescript-model-providers.md)。`router` 仅用于在生成前选择层级。SDK 不再请求第二个模型检查拟议的调用或操作完成声明。

已移除仅用于决策的导入路径 `@agent-inside/core/openrouter` 和 `@agent-inside/core/vercel`、辅助函数 `workersJev` 以及 `DecisionProvider` 类型。`workersProvider` 仍可生成答复。请移除对 `review` 进度阶段、`tool.review`、`answer.review` 和 `verdict` 的处理逻辑。

检查所有设置了 `preview: false` 的调用。这些变更会直接执行，不再经过模型复核或人工确认。只有在这种情况下宿主仍能安全授权的操作，才应保留即时执行功能。

即使用户要求预订四人桌，六人也可能通过输入验证。请在[审批时](../typescript/approval.md#request-approval-in-chat)准确展示变更对象和条件。执行时重新检查权限和业务规则，并通过服务回执确认变更。
