---
title: "餐厅应用如何接入助手"
sourceRevision: ea0597876d37943e6f6a28ddd8d4a63777e3cd810557df26db8621c2293012b3
---

经理可以通过聊天、应用界面或 MCP 客户端查询葡萄酒库存。同一家餐厅的三种查询方式应返回相同的数量。请共享查询逻辑，由[界面](screen.md)决定如何展示结果。

## 在本地测试集成

在此存储库中运行 `npm ci` 和 `npm run example:shared`。[聊天与 MCP 示例](../../examples/typescript/shared.mjs) 使用一个 [库存工具](../../examples/typescript/support/staff-tools.mjs) 来处理两个入口点。两个客户端都返回相同 SKU 的数量。

对于自定义屏幕，[inventoryScreen](../../examples/typescript/screen.mjs) 使用相同的查询。屏幕从 MCP 返回的相同验证字段中生成其答案。示例使用 [Workers AI](providers/cloudflare.md)。

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';

// Called after authentication. Bind inventory to the authorized tenant.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider);
  return screen.handle(request, {
    context: { inventory: session.inventory, canReadInventory: session.canReadStock },
  });
}
```

请发送一个包含 `{"message":"How many red bottles?"}` 的 JSON POST 请求。可选的转录示例将显示文本和模型上下文分开处理。运行 `node --test test/shared.test.mjs` 来测试 HTTP 处理程序，并使用脚本化的 Workers 绑定方式进行测试。同时，请检查访问过滤情况，并验证离线情况下的历史数据投影功能是否正常。

## 餐厅工作流程

餐厅经理会询问到底订购了多少瓶酒，然后会修正日期。不过，一个有效的日期仍然有可能指的是错误的日期。而如何统计订单数量则取决于经理能够访问哪些信息，以及哪些记录可以被视为订单。

1. **批准该请求。** 餐厅应用连接 Workers AI，检查速率限制并绑定组织预算。应用验证用户的餐厅成员身份，并决定允许读取哪些记录。
2. **选择并检查工具。** Agent Inside 向 Jev 查询任务难度和候选读取操作，选择请求路由，并根据对话审核拟议的调用。如果审核发现日期误用了昨天，系统可以在查询订单前要求修正。
3. **从已审核的记录中开始计数。** 订单处理工具会遵循餐厅应用程序中关于数量以及订单结果的规则。仅凭之前的回答，是无法确定今天的订单数量的。
4. **交付并负责相关事宜。** Core负责管理模型上下文，检查已提交的答案，记录使用情况，并处理与JSON或流式传输相关的操作。该餐厅应用程序拥有加密的日志存储功能，以及相关的计费周期和用户界面设计。

对于选定的预订，请参阅[界面提案](screen.md#custom-requests)。

此示例说明了代码的执行路径。[Playground 演示](examples.md#inspect-a-correction)展示了预设的纠正过程，无法预测实际审核的准确性。
