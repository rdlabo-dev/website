---
title: "Agent Harness"
sourceRevision: a1e5bd76db11283ce10196e1fc01337f7a5114e2327fcb8ad68d9ee258368321
---

“四个人吃晚饭要多少钱？”和“把我的预订改成四人”都可能生成 `{ "guests": 4 }`。输入模式允许这两种情况，但只有第二个请求要求变更。

在每轮聊天中，Agent Inside 的 Harness 负责决定如何处理模型提出的建议。

## 工具调用审核

在执行模型提议的工具调用前，SDK 会验证参数，并请审核模型对照请求和对话检查这次调用。默认由同一个模型复核。如果调用被拒绝，只要本轮还有预算，模型就可以修正参数或收集更多依据。对于完全相同的读取请求，审核模型可以再审一次。如果模型没有读取新信息就再次提出被拒绝的变更，Harness 会要求模型向用户询问具体需求，或说明哪些信息无法核实。

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

对于“四个人吃晚饭要多少钱？”，审核模型应拒绝修改预订，允许以只读方式预览价格。两者采用相同的计价规则。

## 回答审核

估价结果可以作为“预计需要 20,000 日元”的依据，却无法证明“我已修改您的预订”。

如果有可用的变更操作，且回答基于估算或缺少工具结果作为依据，Harness 会检查回答是否错误地声称本轮已完成变更。此项检查不包含生成和工具审核时使用的应用指令及当前界面数据。普通的只读回复会跳过这项额外审核。

## 人工审批

审核模型可能出错。它无权授予访问权限或批准写入。应用向客人展示条款，收集决定，并在保存时核对获批的修订版本。实际结果以[服务回执](recovery.md#verify-the-receipt)为准。

## 执行

两种语言的[运行时](../../runtime/BOUNDARIES.md)在每轮对话中做出相同的决策。各 SDK 负责模型调用、工具和存储。外部 MCP 客户端自行运行循环。

## 权衡

复核会消耗时间和 token，也可能拒绝有用的调用。每轮最多允许五次生成请求，生成和审核共用 [token 预算](../guides/http.md#limits)。[基准测试](benchmarks.md)会比较整个任务的结果及为此付出的成本。
