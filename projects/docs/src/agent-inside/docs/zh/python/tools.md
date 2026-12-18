---
title: "注册带类型的函数"
sourceRevision: 8d9695cc5add01f0a130911c3e0c231bf18781e26699e976cd4b2ee9c2e6f6e6
---

## 查询空桌

本次请求应使用顾客获准访问的场所。模型提供用餐人数，应用决定查询哪家餐厅。

```python
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)
```

向 `Agent` 传入 `tools=[tables]`，或[通过 MCP 提供相同的查询](mcp.md)。文档字符串描述查询，参数类型定义输入，返回类型定义公开结果。仅注册调用者有权使用的函数。名称必须唯一。

## 预览变更

报价和审批可以共用一个预览函数。操作声明输入。仅限关键字传递的 `context` 参数接收宿主提供的私有服务。请为可信数据保留此名称。如果已有名为 `context` 且仅限关键字传递的业务参数，请在升级前重命名。

```python
from agent_inside import Agent, action

def quote(guests, *, context):
    return context.booking.preview(guests)

@action(preview=quote, preview_enabled=lambda ctx: ctx.can_view)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, actions=[update], contract_version="1", approve=approve,
                 enabled=lambda name, ctx: ctx.can_edit if name == "update" else ctx.can_view)
```

对于“四个人多少钱？”，调用 `await agent.run(question, context=ctx)`。可用的读取工具是 `preview_update`，它返回摘要、变更和可选的警告，不能消耗批准记录。预览函数必须无副作用，只能返回公开字段和一个私有修订版本。省略 `preview_enabled` 可使整个预览保持私有。

对于“改成三个人”，还需传入 `operation=ctx.operation_id` 和 `journal=ctx.journal`。只有这样才能提供带版本的操作。宿主会在同一事务中重新检查归属、版本和幂等性。参见[审批和恢复](confirmation.md)及 [MCP 操作](mcp.md#offer-a-change)。

## 定义输入

使用具名参数。SDK 接受 `str`、`bool`、安全整数、单一类型的 `Literal` 值、列表和非递归的 `TypedDict` 对象。允许空值的参数（如 `sku: str | None`）仍然必填。要允许省略，请将默认值设为 `None`。在处理程序内验证业务规则。

## 验证读取结果

读取结果除了支持输入类型，还支持有限的 `float` 测量值和由公开值组成的 `dict[str, T]` 集合。例如，`-> list[str]` 会检查 `tables` 返回的每个时段。使用 `TypedDict` 声明公开字段，并在函数内选择这些字段。出现意外字段时，验证会在结果传给模型或 MCP 之前失败。聊天会抛出 `ValueError`，MCP 会返回工具错误。

共享现有函数前，请检查完整的返回类型注解。即使没有返回匹配的记录，MCP 客户端仍能看到所有声明的字段名（包括可选字段）和每个 `Literal` 选项。内部记录包含私有字段时，请使用专门的公开类型。

```python
from typing import TypedDict

class PublicStock(TypedDict):
    available: int
    price: float

def stock(sku: str) -> PublicStock:
    """Check availability and price."""
    row = inventory.get(sku)
    return {"available": row.available, "price": row.price}
```

如果结构固定的记录之前标注为 `dict` 或 `dict[str, Any]`，请按上述方式声明公开字段。对于各门店数量之类的集合，只有当每个键和数量都可公开时，才能使用 `dict[str, int]`。不受支持的注解可能导致整个 MCP 目录无法加载。

无参数函数只接受空参数集。省略返回类型注解会保留原有的 JSON 结果处理方式。使用不受支持的注解会在注册读取工具时抛出 `TypeError`。操作回执仍遵循自己的[审批约定](confirmation.md)。

当有多个读取工具且至少一个结果带有注解时，Chat Completions 内置审核器可看到 `tables(guests) -> string[]` 等签名。摘要仅包含本步骤提供的读取工具。超过 4,096 个 UTF-16 代码单元时，两个 SDK 都会省略整个摘要。

## 从数据库读取

向 `ask_stock` 传入已获授权的 SQLite 连接和[模型](providers/README.md)。

```python
from agent_inside import Agent

async def ask_stock(db, model, question):
    def stock(sku: str) -> int:
        """Count bottles on hand for one SKU."""
        row = db.execute(
            "SELECT coalesce(sum(quantity), 0) FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        return row[0]

    result = await Agent(model=model, tools=[stock]).run(question)
    if result.finish_reason != "completed":
        raise RuntimeError(result.finish_reason)
    return result.text
```

网络 I/O 请使用异步处理程序。同步处理程序会在当前执行流程中直接运行。返回兼容 JSON 的值，并在返回前复制可变缓冲区。

在 Playground 中比较[库存查询](examples.md#inspect-a-lookup)。

## 选择公开字段

如果现有函数返回私有字段，请先对结果进行投影，再验证、分页或向聊天和 MCP 公开。投影函数的返回类型注解描述公开结果。

```python
from agent_inside import read

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@read(to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

在自己的应用中调用 `inventory` 仍会返回原始行。启用分页后，如果首次结果较小，内容将保持不变。对于较大的结果，请用相同筛选条件和 `nextCursor` 收集 JSON 文本片段。如果 `restarted` 为真，请丢弃之前的片段。无法仅凭一页确定总数。每次调用都会重新检查权限并读取当前数据。使用原生游标时请省略 `paginate`。操作可通过 `@action(to_model_output=...)` 选择公开的回执字符串。如果操作使用了投影，操作完成后，`journal.reconcile` 应在 `text` 下返回结构相同的原始回执。两条路径会应用相同的投影。没有投影时，核对过程必须返回公开文本。

## 起草变更

```python
from agent_inside import Agent

def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, proposals=[edit])
```

审核后的提案通过 `result.proposal` 返回，包含 `name` 和 `args`。函数只描述表单，永远不会执行。请在应用中渲染草稿。实际写入仍需单独授权和审批。
