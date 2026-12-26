---
title: "Agent Harness"
sourceRevision: 541dac549d510eb9ed82593611730905b8d561e56681400efd767cb0b0c5b587
---

“四个人多少钱？”和“把预订改为四人”都可能生成输入 `{ "guests": 4 }`。两者都通过模式验证，只有后者要求变更。

Agent Harness 控制模型能看到什么、何时执行拟议的工具调用以及何时停止。在应用内聊天中修改预订涉及两个决定。

| 决策者 | 问题 |
| --- | --- |
| 审核器 | 模型提议的操作是否符合用户要求？ |
| 用户 | 是否按报价将预订改为提议的人数？ |

若未指定审核器，通常由提出调用的模型对照请求进行审核。直接调用和 MCP 调用会跳过 Agent Inside 的聊天审核器。

## 审核工具调用

假设模型听到“四个人多少钱？”后提议修改人数。人数没错，但用户问的是价格。即使有权修改预订，也可能只是想询价。

调用工具前，Agent Harness 请审核器对照对话检查拟议操作。如果审核器拒绝提案，模型可以改选计价工具或请用户澄清含糊的请求。

## 请求用户审批

再看“把预订改为四人”。审核器可能认同用户要求变更，但用户还没看到新价格。

如果工具要求审批，Agent Harness 会保存提案并等待用户决定。

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

用户阅读提案时，如果总价从 200 美元涨到 220 美元，即使人数不变，Agent Harness 也会再次询问。提交获批变更无需再调用模型。

## 审核能确认什么

审核器也会出错。应用要验证预订归属和余位，并在保存变更前再次检查权限和条件。

报价可以支持“总价是 200 美元”这一答复，却不能证明预订已变更。处理变更的智能体还会审核答复。要核实更新是否发生，请查看[预订服务的回执](../reference/errors.md#when-the-outcome-is-unknown)。

审核消耗时间和 token，也可能拒绝有效提案。[基准测试](benchmarks.md)衡量任务完成情况及其成本。
