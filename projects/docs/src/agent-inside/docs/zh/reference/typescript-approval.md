---
title: "审批 API 参考（TypeScript）"
sourceRevision: 132cf4d03102274956bd09901ac85bfdaac96381a95c1ed235c95ebf24572adc
---

## 预览字段

在预览中返回以下字段。序列化后的提案不得超过 16 KiB。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `revision` | string | 是 | — | 涵盖所有重要条款的非空白私有版本。提交时再次检查。 |
| `summary` | string | 是 | — | 拟议变更的非空白说明。 |
| `changes` | 对象 | 是 | — | 显示变更效果的非空公开字段。 |
| `warnings` | 字符串列表 | 否 | 无 | 征求决定前显示每条警告。 |

待审批的公开结果省略 `revision`。参阅[预览结果示例](../typescript/approval.md#preview-the-change)。

### 提交时核实已批准的条件

批准后，SDK 将 `actionId` 和 `revision` 传给 `execute` 回调。初始请求、决定和恢复使用相同的契约版本。直接调用默认使用工具 ID。

| 条件 | 状态 |
| --- | --- |
| 审批时重新计算预览发现条件不同 | `pending`，带有新的 `actionId` |
| 服务在提交前发现冲突，抛出 `VersionConflictError`，未写入 | `not_executed` |
| 服务确认已批准的变更 | `executed` |
| 用户拒绝 | `rejected` |
| 无法验证写入结果 | `outcome_unknown` |

## 决定与恢复属性

函数和表单使用[直接调用选项](typescript-tools.md#properties-for-direct-calls)。聊天请参阅[决定参数](typescript-agent.md#approve-or-reject-a-proposal)和[结果字段](typescript-agent.md#result)。MCP 请参阅[宿主审批](../examples/typescript-mcp.md#approve-changes-in-the-host)。

如需[诊断](logging.md)，每次直接调用都传入 `logger`，包括批准、拒绝和 `restore`。SDK 不会将它与提案一起保存。

## 设置审批时限

在第二个参数中设置 `approvalTimeoutMs`，适用于直接调用 `updateBooking` 等工具或使用 `agent.run()` 或 `agent.handle()` 时。

| 设置 | 行为 |
| --- | --- |
| 类型 | 正整数 |
| 单位 | 毫秒 |
| 默认值 | `900000`（15 分钟） |
| 设置时机 | 创建提案时。作出决定时无法更改。 |
| 开始时间 | SDK 发出提案时 |
| 恢复 | 保留原过期时间 |
| 重新审批 | SDK 发出新提案时重新计时，时长不变 |
| 新请求 | 除非重新指定时长，否则使用默认值 |

## 使用模型建议表单值

如需协助填写预订表单，将 `updateBooking` 的输入模式用作答复类型，不注册任何工具。对于两人预订，“再加两位客人”会生成 `{ guests: 4 }`。用此值填写表单，预订保持不变。

为 `model` 和 `storage` 分别使用聊天模型和存储，为 `form` 使用应用的预订表单。若验证会转换值，请单独定义表单模式，并在创建提案时只转换一次输入。

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two more guests', {
  storage, ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') {
  form.fill(draft.output)
}
```

用户检查并编辑字段后，[根据表单值创建提案](../typescript/approval.md#request-approval-in-a-form)。

## 相关资源

- [存储和提交保证](../typescript/approval.md#save-changes-in-a-booking-service)
- [恢复](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [价格计算](../../test/booking.ts)
- [SQLite 存储](../../examples/storage/sqlite.ts)
- [表单审批](../../test/direct.mjs)
- [应用流程](../../test/app-journeys.mjs)
