---
title: "基准测试"
sourceRevision: 583643777d797c3aa3e12242102472af96ba131ac22bd5e0cce457395c33a42a
---

审核拟议的调用能避免多少错误？这是否值得增加一次模型请求？请在相同条件下比较任务结果、token 用量和耗时。

## 脚本化检查

顾客把“蓝色”更正为“红色”。即使最终回答正确，系统仍有可能多查了一次蓝色商品的库存。[Promptfoo 回归测试](../../BUILD.md#scripted-regressions-and-playground)会同时检查回答和调用记录。模拟的 token 数量只用于测试用量统计。

## τ-bench text-v1

[对比测试](../../BUILD.md#performance-on-τ-bench-text-v1)使用官方评估器和自定义编排逻辑，比较 Agent Inside、Vercel AI SDK 与 τ-bench 自带的智能体。为单独衡量工具调用审核的影响，还设置了一个接受所有调用提案的对照版本。

所有操作均由模拟器执行。这套测试不涵盖回答审核、宿主授权、人工审批或恢复。这些功能另有测试。

配置完成后，运行 `npm run benchmark` 可预览配置。[实际测试](../../BUILD.md#paid-comparison)需要明确选择参加，并会产生费用。
