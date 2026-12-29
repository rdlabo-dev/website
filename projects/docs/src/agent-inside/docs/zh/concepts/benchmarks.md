---
title: "基准测试"
sourceRevision: 67ad63ceee1415f6d9b30132932c58bbef02a3d7c1fa3f74dd02a5d30ff88804
---

助手正确回答了红色款的库存数量。它查询了几次库存服务？

## 脚本场景

[Promptfoo 回归测试](../../CONTRIBUTING.md#scripted-regressions)分别检查答复和查询顺序。

| 场景 | 预期调用 |
| --- | --- |
| 用户指定红色 | 查询一次红色 |
| 用户未指定颜色 | 等用户指定颜色后再查库存 |
| 模型先提议不支持的颜色，再提议红色 | 拒绝无效输入，只查询一次红色 |

脚本提供固定的答复和 token 数，用于测试模式验证和重试。红色和蓝色都是有效输入，因此用户要查红色时，即使模型请求查询蓝色，仅靠验证也无法发现错误。这些脚本也无法反映模型犯此类错误的频率。

## 工具描述

[工具描述研究](../../benchmark/tool-descriptions/README.md)比较了 SDK 在查询前向模型展示不同的模式细节时，任务成功率、延迟和 token 用量有何变化。

## τ-bench text-v1

实测时，自定义运行器向 Vercel AI SDK、τ-bench 默认智能体和 Agent Inside 分配相同任务，由官方评估器评分。可选的 `router-agent` 测试目标在三个层级使用同一模型，以衡量分类的额外开销。

### 解读结果

[2026 年 12 月的报告](../../benchmark/results.md)比较了 Agent Inside 的两个版本、τ-bench 内置智能体、Mastra、Vercel AI SDK 和 OpenAI Agents SDK 在同一组 900 项任务上的表现。

当时，我们的 Vercel AI SDK 适配器只将最后一步带入下一轮。现在它会保留所有步骤，包括之前的工具结果。这一变化对评分的影响尚不明确。

在 `comparison.json` 中比较相同任务的成功和退化情况。除完成情况外，还要考虑 token 用量、耗时和智能体估算成本。缺失的测量值视为未知。模拟器和评判模型的费用另计。

### 复现实验

[设置固定版本的环境](../../benchmark/README.md)，然后运行 `npm run benchmark` 查看智能体、模型和任务数。仅[实时比较](../../benchmark/README.md#paid-comparison)会产生模型费用。请在相同配置下比较结果，并保留版本和试验日志。

### 局限性

只有模拟器会执行操作。适配器将所有操作公开为查询，因此该基准无法衡量用户审批、恢复或授权。这些行为由[单独的测试](../../CONTRIBUTING.md#approval-and-recovery)覆盖。
