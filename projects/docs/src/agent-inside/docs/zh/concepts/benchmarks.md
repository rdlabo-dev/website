---
title: "基准测试"
sourceRevision: 8566fed55f51948f670e7a0add052137a508154984bb1cc34f15bcc791ca6e3c
---

用户把“蓝色”改为“红色”，助手正确回答了红色的库存数量。它是否也查询了蓝色的库存？

## 脚本场景

[Promptfoo 回归测试](../../CONTRIBUTING.md#scripted-regressions)分别检查答复和查询顺序。

| 场景 | 预期调用 |
| --- | --- |
| 用户指定红色 | 查询一次红色 |
| 用户未指定颜色 | 等用户指定颜色后再查库存 |
| 用户改为红色后模型仍提议蓝色 | 拒绝蓝色，查询红色 |

脚本提供固定答复和 token 数，展示 Agent Harness 如何处理已知错误，无法反映模型犯这些错误的频率。

## τ-bench text-v1

实测时，自定义运行器向 Vercel AI SDK、τ-bench 默认智能体和 Agent Inside 分配相同任务，由官方评估器评分。为单独衡量工具审核的影响，请将 Agent Inside 与在本地接受所有提案的配置比较。

### 解读结果

在 `comparison.json` 中比较相同任务的成功和退化情况。除完成情况外，还要考虑 token 用量、耗时和智能体估算成本。缺失的测量值视为未知。模拟器和评判模型的费用另计。

### 复现实验

[设置固定版本的环境](../../benchmark/README.md)，然后运行 `npm run benchmark` 查看智能体、模型和任务数。仅[实时比较](../../benchmark/README.md#paid-comparison)会产生模型费用。请在相同配置下比较结果，并保留版本和试验日志。

### 局限性

只有模拟器会执行操作。适配器将所有操作公开为查询，因此该基准无法衡量用户审批、恢复、授权或答复审核。这些行为由[单独的测试](../../CONTRIBUTING.md#approval-and-recovery)覆盖。
