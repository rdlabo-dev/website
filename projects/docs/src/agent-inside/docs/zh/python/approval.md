---
title: "审批（Python）"
sourceRevision: da2584adac911d198293eff3bebde70d2842eb6d3dbd9614f3c5072cf504a40b
---

用户询问“四个人多少钱？”时，智能体不应将预订改成四人。

如果用户明确要求“把预订改为四人”呢？

如果总价从 100 美元翻倍到 200 美元，用户可能想先看新价格再决定。

Agent Inside 可以在运行工具前暂停，请用户审批。

> 修改今晚的预订 B42 吗？
> - 人数 2 → 4
> - 总价 $100 → $200
>
> 批准或拒绝

用户批准提案时，Agent Inside 会重新核对价格。若价格从 200 美元涨到 220 美元，SDK 将返回新提案供用户审批。在用户同意新总价前，预订仍为两人。

本指南介绍如何为变更用餐人数请求审批，并按用户批准的条件恢复操作。

[无需 API 密钥即可试用价格变更和二次审批](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py)

## 运行工具前请求审批

给工具添加 `preview` 回调，以便更新预订前请求审批。

工具将准备提案与应用获批变更分开处理。

| 步骤 | 用途 | 将两人预订改为四人 |
| --- | --- | --- |
| `preview` | 为用户准备提案 | 显示总价将从 100 美元涨到 200 美元，预订仍为两人 |
| 函数体 | 应用获批的变更 | 确认获批条件仍成立，再将预订改为四人 |

### 预览变更

预订 B42 为两人，每人 50 美元。应用识别预订并检查用户权限。通过 `booking` 和 `permission` 这两个字段传入两项信息，它们属于 `Context`。

```python id=approval-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Booking:
    id: str
    guests: int
    total: int
    price: int

@dataclass
class Context:
    booking: Booking
    permission: Literal["none", "readonly", "readwrite"]

booking = Booking(id="B42", guests=2, total=100, price=50)
```

先定义 `quote()` 计算新总价。它返回含有三个键的字典。

| 键 | 用途 |
| --- | --- |
| `summary` | 用于确认对话框的简短提案说明 |
| `changes` | 拟议变更前后的人数和价格 |
| `revision` | 将预订 ID 与新旧人数和总价组合成字符串。ID 能区分人数和价格相同的预订 |

```python id=approval-quote
def quote(booking: Booking, guests: int):
    total = guests * booking.price
    return {
        "revision": f"{booking.id}:{booking.guests}:{booking.total}:{guests}:{total}",
        "summary": f"Change booking {booking.id} for tonight?",
        "changes": {
            "guests": {"before": booking.guests, "after": guests},
            "total": {"before": booking.total, "after": total},
        },
    }
```

查看四人报价。

```python id=approval-inspect-quote
import json

print(json.dumps(quote(booking, 4), ensure_ascii=False, indent=2))
```

```json id=approval-quote-result
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

开头的对话框从 `summary` 键获取问题，从 `changes` 获取人数和总价。

### 应用获批变更

定义 `update_booking` 来更改人数。提供 `preview` 回调时，也要设置稳定的 `id` 来标识工具。

```python id=approval-update-booking
from typing import Annotated, TypedDict
from pydantic import Field
from agent_inside import VersionConflictError, memory_storage, tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context: Context):
    return quote(context.booking, guests)

@tool(id="booking.update", enabled=lambda context: context.permission == "readwrite", preview=preview)
def update_booking(guests: Guests, *, context: Context, revision: str, action_id: str) -> Receipt:
    """Change the guest count on a booking."""
    if not revision or not action_id or context.permission != "readwrite":
        raise PermissionError("Approval and write access required")
    booking = context.booking
    current = quote(booking, guests)
    if revision != current["revision"]:
        raise VersionConflictError()
    booking.guests = guests
    booking.total = current["changes"]["total"]["after"]
    return {"status": "completed", "text": f"Guest count updated to {guests}. The total is ${booking.total}."}
```

如果餐厅无法安排四人就餐，请在 `preview` 中抛出应用错误。直接调用工具或使用 `agent.run()` 时，错误会向上传播。HTTP 和 MCP 会隐藏异常详情。首次检查失败时，SDK 不会保存提案。如果在审批时检查失败，预订保持不变，原提案仍处于待审批状态。

用户批准后，SDK 再次调用 `preview`，将 `revision` 与原提案中的值比较。检查后价格仍可能立刻变化，因此函数体在保存前会再次调用 `quote()`。

| 检查时机 | 条件变化时的行为 |
| --- | --- |
| 审批时在 `preview` 中检查 | SDK 返回状态为 `pending` 的新提案。请重新请求审批 |
| 保存前在函数体中检查 | 应用停止更新并发出 `VersionConflictError`。SDK 向调用者返回 `not_executed` |

即使设置了 `preview=False`，也必须将余位和价格检查与写入放在同一个原子操作中。仅在确定未发生写入时才抛出 `VersionConflictError`。使用 `preview=False` 直接调用并立即执行时，异常会传给应用。如果写入可能已成功，请先核实原操作再重试。

## 测试价格变化时的行为

用断言验证在用户批准新价格前预订不变。在异步函数中运行含 `await` 的示例。

### 检查写入权限

以只读用户身份直接调用 `update_booking`。

```python id=approval-test-permissions
storage = memory_storage()
reader: Context = Context(booking, "readonly")
try:
    await update_booking(4, context=reader, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("A read-only user was able to request a change")
assert (booking.guests, booking.total) == (2, 100)
```

权限为 `readonly` 时，调用引发 `PermissionError: Access denied`。不会创建提案，也不会修改预订。

### 价格变化时再次询问

现在以具有写入权限的用户身份调用 `update_booking`，指定四人。状态 `pending` 表示工具正在等待用户决定。预订仍是两人。

```python id=approval-propose
context: Context = Context(booking, "readwrite")
initial = await update_booking(4, context=context, storage=storage)
assert initial.status == "pending"
assert (booking.guests, booking.total) == (2, 100)
print(initial.changes)  # Total $100 → $200
```

假设用户查看 200 美元的提案时，单价从 50 美元涨至 55 美元。传入屏幕上提案的 `action_id`，模拟用户选择批准。

```python id=approval-reprice
booking.price = 55
revised = await update_booking(
    action_id=initial.action_id, action="approve", context=context, storage=storage,
)
assert revised.status == "pending"
assert revised.action_id != initial.action_id
assert (booking.guests, booking.total) == (2, 100)
print(revised.changes)  # Total $100 → $220
```

状态再次变为 `pending`。新提案的 ID 不同，原预订保持不变。

### 批准或拒绝

显示新价格。如果用户批准，这次请传入 `revised.action_id`。

```python id=approval-approve
result = await update_booking(
    action_id=revised.action_id, action="approve", context=context, storage=storage,
)
assert result.status == "executed"
assert (booking.guests, booking.total) == (4, 220)
```

要试验拒绝提案，请用以下代码替换最后的批准步骤，从头再次运行示例。

```python id=approval-reject
result = await update_booking(
    action_id=revised.action_id, action="reject", context=context, storage=storage,
)
assert result.status == "rejected"
assert (booking.guests, booking.total) == (2, 100)
```

每一步都要比较提案总价和实际预订总价。最后两行显示 220 美元提案的两种可能结果。

| 用户操作 | 状态 | 预订人数 | 预订总价 | 提案总价 |
| --- | --- | ---: | ---: | ---: |
| 变更前 | — | 2 | $100 | — |
| 请求改为四人 | `pending` | 2 | $100 | $200 |
| 涨价后批准 $200 的提案 | `pending` | 2 | $100 | $220 |
| 批准 $220 的提案 | `executed` | 4 | $220 | — |
| 拒绝 $220 的提案 | `rejected` | 2 | $100 | — |

## 在应用中请求审批

刚才直接调用的 `update_booking` 工具也可用于[现有表单](#request-approval-in-a-form)、[AI 聊天](#request-approval-in-chat)或 [MCP 服务器](#request-approval-over-mcp)。

工具已能计算新价格并核对获批条件。每个界面都需要展示提案并将用户决定传回工具。

以 [`update_booking` 的定义](#ask-for-approval-before-running-a-tool)为起点，分别测试各示例。测试价格变化后，将预订重置为两人，每人 50 美元，共 100 美元。

### 创建确认对话框

状态为 `pending` 时，在屏幕上标明预订，并用 `summary` 和 `changes` 显示开头的对话框。显示所有 `warnings`，将 `expires_at` 转成日期和时间，让用户知道提案何时过期。

对话框和工具使用不同的值来标识提案和检查条款。

| 字段 | 定义或获取位置 | 标识对象 |
| --- | --- | --- |
| `id` | 使用 `@tool` 的工具定义 | 工具，本例为 `booking.update` |
| `tool_id` | 待审批结果 | 创建提案的工具 |
| `thread_id` | 结果 | 从初始请求到完成的操作序列 |
| `action_id` | 待审批结果 | 向用户展示的具体提案 |
| `revision` | 由 `preview` 返回并传给函数体 | 请求用户批准的预订和条款 |

即使在同一线程中，替代提案也会获得新的 `action_id`。发送给界面的待审批结果不含 `revision`。

每次读写都要检查已验证用户能否访问预订。打开对话框前，在用户会话中保存线程 ID 和所显示的提案 ID。关闭对话框而未决定时，提案仍待审批。

流程涉及多个请求时，请使用[持久化存储](storage.md#choose-a-storage-format)。每次请求都根据已验证用户的当前权限和目标预订重建 `context`。

### 在表单中请求审批

用户选择审核变更时，将表单中的人数读入 `guests` 并传给 `update_booking`。在服务器上构建批准或拒绝的参数。切勿将模型输出或原始请求体直接转发给 `update_booking`。

```python id=approval-form-offer
storage = memory_storage()
context: Context = Context(booking, "readwrite")
guests = 4

offer = await update_booking(guests, context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread ID")
```

提交时，从用户会话中取回已保存的提案 `offer`。将表单显示的 ID 放入 `submitted_action_id`，用户的决定放入布尔值 `approved`。若工具返回新的待审批提案，刷新对话框前先替换会话中的提案及其 ID。

```python id=approval-form-decision
if offer.status == "pending":
    if submitted_action_id != offer.action_id or not isinstance(approved, bool):
        raise ValueError("Review the current proposal")
    decision = await update_booking(
        action_id=offer.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
    if decision.status == "pending":
        offer = decision
    print(decision.status)
```

### 在聊天中请求审批

在聊天智能体中注册 `update_booking`。若工具有 `preview` 回调，`Agent` 就需要 `version`。

这里 `booking-v1` 标识工具契约。审批时，SDK 检查契约是否与创建提案时一致。线程版本在每次保存时递增，而 `revision` 反映报价条款。

```python id=approval-chat-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

storage = memory_storage()
context: Context = Context(booking, "readwrite")
client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[update_booking], version="booking-v1")
chat_result = await agent.run("Change my booking to four guests.", context=context, storage=storage)
```

要[恢复丢失的首次答复](storage.md#recover-a-missing-first-reply)，请在发送问题前保存 UUID，并通过 `new_thread_id` 传入。发送下一次请求前，先用同一 ID 恢复。通过智能体或 MCP 立即写入时，SDK 会提供 `action_id`，但不提供 `revision`。如果结果不确定，请用该 ID 查找回执。直接调用并立即执行时，需要使用应用自己的请求 ID。一个线程可以包含多次操作。

只向有权决定的用户展示提案。要回答“四个人多少钱？”等问题，请单独注册一个与 `update_booking` 共用计价逻辑的只读工具。

状态为 `pending` 时，`decide()` 调用应用函数 `confirm_booking_change()` 打开对话框。实现此函数时，批准返回 `True`，拒绝返回 `False`，用户未做决定就关闭对话框时返回 `None`。

```python id=approval-chat-decide
async def decide(result, confirm_booking_change):
    while result.status == "pending":
        approved = await confirm_booking_change(result)
        if not isinstance(approved, bool):
            break
        result = await agent.run(
            action_id=result.action_id, action="approve" if approved else "reject",
            context=context, storage=storage,
        )
    return result
```

将 `agent.run()` 的结果和回调 `confirm_booking_change()` 传给 `decide()`。

```python id=approval-chat-result
try:
    chat_decision = await decide(chat_result, confirm_booking_change)
    if chat_decision.status == "executed":
        print(chat_decision.output)
finally:
    await client.close()
```

若工具再次返回 `pending`，下次循环会显示新提案。关闭对话框则退出循环，不发送决定。

本例在同一进程中等待决定。若决定通过另一个请求到达，请向 `agent.run()` 传入包含用户当前权限的新 `context`。

### 通过 MCP 请求审批

MCP 服务器每次工具调用只征求一次决定。价格变化时，各界面对新提案的处理方式不同。

| 界面 | 价格变化时的行为 |
| --- | --- |
| 表单 | 用 `update_booking` 返回的新提案刷新对话框 |
| 聊天 | `decide()` 使用 `agent.run()` 返回的新提案重新打开对话框 |
| MCP | 客户端收到工具错误。宿主从原线程获取新提案并展示给用户 |

要在 MCP 服务器上注册 `update_booking`，请提供两个应用函数。

- `storage_for` 返回限定为已验证用户和目标预订的存储。
- `approve` 向该用户显示提案，批准返回 `True`，拒绝返回 `False`。若用户关闭对话框，则引发异常中止决策。MCP 客户端收到工具错误，提案仍待审批。

```python id=approval-mcp-server
from agent_inside.mcp import create_mcp_server

version = "booking-v1"

def create_booking_server(storage_for, approve, authenticated_guest):
    return create_mcp_server(
        "restaurant", version=version, tools=[update_booking],
        storage=storage_for, approve=approve,
        context=authenticated_guest, allowed_hosts=["booking.example.com"],
    )
```

将两个函数传给 `create_booking_server()`，同时传入 `authenticated_guest`，该函数为每个已验证请求返回一个 `Context`。回调 `approve` 通过关键字参数接收 `offer` 和 `context`。

宿主必须在仅授权用户可操作的界面中获取决定。仅凭工具参数或 MCP 客户端的声明无法证明已批准。打开对话框前，为该用户和预订记录工具 ID、服务器版本、线程 ID 和提案 ID。

#### 条款变化时重新请求审批

价格变化导致工具错误时，原线程已保存新提案。宿主应调用 `update_booking.restore()` 获取它。不要重发 `tools/call`。

向以下函数传入保存的线程 ID、重新核实用户和预订后的最新 `context`、存储选择器 `storage_for` 和回调 `confirm_offer`。让 `confirm_offer` 显示最新提案，批准返回 `True`，拒绝返回 `False`，关闭对话框返回 `None`。恢复和决策都使用原服务器的 `version`。

```python id=approval-mcp-review
async def review_booking(thread_id: str, context: Context, storage_for, confirm_offer):
    access = {"context": context, "storage": storage_for(context), "version": version}
    result = await update_booking.restore(thread_id, **access)
    while result.status == "pending":
        approved = await confirm_offer(result)
        if not isinstance(approved, bool):
            break
        result = await update_booking(
            action_id=result.action_id, action="approve" if approved else "reject", **access,
        )
    return result
```

让 `confirm_offer` 在显示新提案前记录其 ID。用户关闭对话框时退出，不发送决定。若提交决定后再次收到 `pending` 响应，请用户审核最新条款。若无法确认结果，请[核实原操作](#recover-when-no-response-arrives-after-approval)。

## 管理待审批提案

回到[表单示例](#request-approval-in-a-form)，从应用刚显示四人提案的地方继续。

### 允许用户编辑提案

假设用户决定改为三人。将新人数读入 `edited_guests`，拒绝四人提案，再创建三人提案。

```python id=approval-edit
if offer.status == "pending":
    discarded = await update_booking(
        action_id=offer.action_id, action="reject", context=context, storage=storage,
    )
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update_booking(edited_guests, context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread ID")
```

新提案就绪后，替换会话中的线程 ID 和提案 ID，显示三人总价。若不确定原拒绝是否成功，发送其他请求前先检查原线程。

### 恢复待审批提案

若用户在决定前刷新页面，将会话中的线程 ID 传给 `update_booking.restore()`。确认用户仍有权修改预订，并使用该预订对应的存储。

```python id=approval-restore
pending_offer = await update_booking.restore(thread_id, context=context, storage=storage)
if pending_offer.status == "pending":
    print(pending_offer.summary, pending_offer.changes)
```

若状态为 `pending`，使用恢复的提案 ID 重新打开对话框。

### 设置审批时限

若报价仅在五分钟内有效，请设置 `approval_timeout_ms`，设置时机为[创建提案](#request-approval-in-a-form)时。

```diff id=approval-timeout
- offer = await update_booking(guests, context=context, storage=storage)
+ offer = await update_booking(guests, context=context, storage=storage, approval_timeout_ms=5 * 60 * 1000)
```

默认审批时限为 15 分钟。

## 在预订服务中保存变更

到目前为止，工具直接在 `booking` 中更新人数和总价。在实际服务中，用户审核提案时，其他客人可能订走最后一桌，员工也可能调整价格。

### 检查权限和条款

即使用户批准了 220 美元的四人预订，保存时也可能只剩两个座位。更新数据库前，再次核实 `preview` 提供的余位和价格。

将所有可能影响审批的条件纳入 `revision`，该值由 `quote()` 返回。除预订 ID、人数和价格外，还可能包括余位和费用。在函数体中锁定预订、余位和计价行，在同一事务中检查写入权限和当前条件。

若已无法安排四人，保留原预订并发出 `VersionConflictError`。应用收到 `not_executed`，告知用户预订未变。

对于“只有全额退款才取消”等附条件请求，准备提案和保存前都要核实条件成立。

### 防止重复写入

即使用户点击两次批准，同一提案最多只能更新一次预订。SDK [检查线程版本](storage.md#prevent-conflicting-updates)，确保只有一个请求能执行函数体。

预订服务也必须保证每个提案最多更新一次。例如，在 PostgreSQL 中，对 `scope_id`（授权范围）与 `action_id`（提案 ID）两列添加联合唯一约束。更新预订的事务开始时就插入这对值。

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

首次插入返回提案 ID，可继续更新。若该组合已存在，插入不返回任何行。检查原操作结果后结束，不再更新预订。

### 保存回执

预订服务会记录哪个提案导致了变更、涉及哪笔预订和具体改动。这份结果记录就是回执。

在函数返回的字典中，将 `text` 设为确认消息，将 `status` 设为 `completed`。在输出模式中包含这两个键。请勿在确认消息中包含私密信息。

对于在线程中跟踪的变更，`text` 经 UTF-8 编码后不得超过 4,096 字节（4 KiB）。如果内容为空白或超过此上限，SDK 会将答复和已保存线程中的整条确认消息替换为“Action completed.”。已完成的写入不受影响。

本例中，在刚插入的行中记录人数从两人改为四人、最终总价 220 美元。预订更新和回执一起提交。如果失败，事务可回滚两次写入，包括提案 ID。

| 存储位置 | 内容 |
| --- | --- |
| 通过 `ThreadStorage` 使用的 SDK 存储 | 对话历史、待审批提案、智能体执行状态和结果 |
| 预订服务数据库 | 确认的人数和价格，以及每个提案 ID 的回执 |

SDK [保存线程](storage.md#save-even-when-there-are-no-new-messages)的事务与预订服务保存预订和回执的事务是分开的。

## 审批后未收到答复时恢复操作

假设用户点击批准后连接立即中断。即使没有显示确认信息，预订也可能已变更。

在表单中，用打开对话框前保存的线程 ID 核实原操作。重发任何变更前都要先检查。

```python id=approval-recover
saved = await update_booking.restore(thread_id, context=context, storage=storage)
print(saved.status)
```

聊天时使用 [`agent.restore()`](agent.md#retrieve-a-conversation)。使用 MCP 时，请[包含原服务器版本](#request-approval-again-when-the-terms-change)，传给 `update_booking.restore()`。

| 恢复后的状态 | 含义 |
| --- | --- |
| `pending` | 最新提案正在等待用户决定 |
| `executed` | 已确认预订变更 |
| `rejected` | 用户拒绝了提案 |
| `not_executed` | 已确认预订未变 |
| `outcome_unknown` | 不确定预订是否变更 |

提案过期后，`update_booking.restore()` 可能返回一个结果，其中 `status` 为 `None`。若结果不明，请[核实原操作](#check-an-operation-with-an-unknown-outcome)。

### 显示已确认的变更

核对恢复的提案 ID 是否与提交的一致。显示预订服务回执中确认的人数和价格。若无法读取最新预订详情，只重试读取。

### 检查结果未知的操作

如果服务器在预订服务提交变更后立即停止，SDK 可能未能保存结果。线程只记录执行已开始，恢复时返回 `outcome_unknown`。

将恢复的 `action_id` 与打开对话框前保存的提案 ID 比对。用该 ID 在预订服务中查找回执。尚未找到回执可能意味着操作仍在进行。请等到[核实原操作结果](../reference/errors.md#when-the-outcome-is-unknown)后再重新发送变更。

## 小结

在 `update_booking` 上定义预览和更新逻辑后，表单、AI 聊天和 MCP 共用计价逻辑并核对相同的获批条款。

[存储](storage.md)保留提案和执行状态。即使关闭应用，用户也能在提案过期前返回，查看最新条款并做出决定。

在预订服务中，保存前应再次检查获批条款，每个提案 ID 只允许更新一次。如果答复丢失，请先用该 ID 查找回执，再决定下一步。

- [预览字段与审批参数](../reference/python-approval.md)
