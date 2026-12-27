---
title: "审批 API 参考（Python）"
sourceRevision: 3cfd00bde427cc46fb7b35dcc25794f49de44140d6e5eaa18e324d30bb47b412
---

## 预览字段

在预览中返回以下字段。序列化后的提案不得超过 16 KiB。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `revision` | string | 是 | — | 涵盖所有重要条款的非空白私有版本。提交时再次检查。 |
| `summary` | string | 是 | — | 拟议变更的非空白说明。 |
| `changes` | 对象 | 是 | — | 显示变更效果的非空公开字段。 |
| `warnings` | 字符串列表 | 否 | 无 | 征求决定前显示每条警告。 |

### 向用户显示变更

`context.quote(4)` 计算变更但不保存。不要公开 `revision`。向顾客显示摘要、变更和警告。这里的 `total` 以美元计。参阅[全部预览字段](#preview-fields)。

```json
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

### 提交时核实已批准的条件

定义 `update_booking` 后，SDK 会添加 `update_booking.restore()`，用于读取已保存的提案或回执。固定工具 ID `booking.update`，重新打开已保存的线程时保留注册名。线程中的每份提案都有唯一的 `action_id`，并包含已批准的 `revision`。

如果 `revision` 或 `action_id` 没有默认值，`preview=False` 会在执行前引发 `TypeError`。
智能体和 MCP 操作应同时声明或同时省略 `revision` 和 `action_id`。使用这两个参数和 `context` 时，仅允许按关键字传入。将名为 `action_id` 的业务字段映射到其他名称的工具参数。

提交时，`context.change` 必须在同一原子操作中检查访问权限、用餐人数和已批准的修订版本，并确保每个变更操作 ID 最多写入一次。如果提交时版本发生变化，且服务确认没有写入任何数据，处理程序可以抛出 `VersionConflictError`。SDK 向调用者报告 `not_executed`。

初始请求、决定和恢复应使用相同的契约版本。直接调用默认使用工具 ID。

## 决定与恢复选项

使用 Python 的参数名传入原始 JSON 值。对于嵌套的 Pydantic 模型，请传入原始字典，让每次预览只对相同输入验证一次。验证别名应使用唯一的字符串。包装器将 `action`、`action_id`、`storage`、`version`、`preview` 和 `approval_timeout_ms` 保留给宿主。若传输时的名称冲突，请使用字段别名。

函数和表单使用[直接调用选项](python-tools.md#direct-call-options)。聊天请参阅[决定参数](python-agent.md#approve-or-reject-a-proposal)和[结果字段](python-agent.md#result)。MCP 请参阅[宿主审批](../examples/python-mcp.md#approve-changes-in-the-host)。

## 设置审批时限

提案默认 15 分钟后过期。如需设为 5 分钟，请将 `approval_timeout_ms=5 * 60 * 1000` 与 `context` 一同传给 `update_booking`、`agent.run` 或宿主的 `handle` 选项。使用正整数，单位为毫秒。
创建提案时设置时长，作出决定时无法更改。
时限从 SDK 发出提案时算起。恢复提案会保留原过期时间。若条件改变，新提案将重新开始计时，时长不变，并需再次决定。新请求使用默认时长，除非再次指定。

## 编辑表单

从[表单处理程序](../python/approval.md#request-approval-in-a-form)开始。

[替换待审批提案](../python/approval.md#let-users-edit-a-proposal)

### 从现有表单创建提案

这里的 `form` 是应用的预订表单。用户可以先编辑建议值，再请求预览。不带工具的模型负责填写表单。表单使用编辑后的值直接调用函数。

仅当验证不改变可编辑值时才复用输入模式。否则请使用简单的表单模式，并在创建提案时转换一次值。

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form, storage):
    draft = await Agent(model).run(
        "Add two more guests", storage=storage, ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form, storage)
```

## 相关资源

- [存储和提交保证](../python/approval.md#save-changes-in-a-booking-service)
- [恢复](../python/approval.md#recover-when-no-response-arrives-after-approval)

- [价格计算](../../test/booking.py)
- [SQLite 存储](../../examples/storage/sqlite_store.py)
- [表单审批](../../test/direct.py)
- [重启测试](../../test/journey.py)
