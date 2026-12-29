---
title: "Agent Harness"
sourceRevision: 2f77832549197153307608fdee2ecdb8b93d5bfde17041cb6fc56cb3c38e7410
---

“四个人多少钱？”和“把预订改为四人”都可能生成输入 `{ "guests": 4 }`。两者都通过模式验证，只有后者要求变更。

## 选择模型

先使用一个模型。如果请求的难度不一，可以配置三个层级，并按需选用轻量模型负责路由。路由模型只接收一次当前问题。随后，选中的模型根据对话内容和已授权的工具作答。参阅 [TypeScript](../typescript/agent.md#route-questions-by-difficulty) 和 [Python](../python/agent.md#route-questions-by-difficulty) 示例。

## 检查工具调用

对于价格问题，请提供能计算总价而不更改预订的查询工具。SDK 会检查工具是否可用并验证参数。提案无效时，SDK 可以将其退回模型进行纠正。即使人数通过了验证，也可能与用户要求的人数不符。同样，通过验证的变更也可能并非用户想执行的操作。

如果用户说“只有能保留原来的靠窗桌，我才想把预订改为四人”，SDK 会要求模型确认能否为四人保留原来的靠窗桌。如果无法确认，模型应说明原因，不提出变更。预订服务必须在保存前再次核实这一条件。

## 请求用户审批

如果用户要求“把预订改为四人”，请显示预订信息、用餐人数和新价格。需要审批时，Agent Harness 会保存提案并等待用户决定。

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

用户阅读提案时，如果总价从 200 美元涨到 220 美元，即使人数不变，Agent Harness 也会再次询问。提交获批变更无需再调用模型。

## 核实结果

报价可以支持“总价为 200 美元”这一答复，但不能证明预订已更改。提交变更时，业务服务会重新检查预订归属、权限和余位。请显示[服务回执](../reference/errors.md#when-the-outcome-is-unknown)来确认更新。

[基准测试](benchmarks.md)衡量任务成功率、耗时和 token 用量。
