---
title: "使用自定义请求并提出界面操作建议"
sourceRevision: 56f2dc8e4d92f361e044f61732885d0bf5dda2b788906ebe10caa22ea3954331
---

## 一次性注册目录

为 [聊天和 MCP](tools.md#restrict-a-screen-to-the-current-shop) 使用相同的工具。[库存示例](../../examples/typescript/screen.mjs) 接受包含 `{"message":"How many red bottles?"}` 的 JSON POST 请求。在每次调用中，验证调用者身份，并将授权的门店服务作为 `context` 传递。

## 自定义请求

如果请求体采用其他格式，请在 HTTP 处理程序中限制大小并解析 JSON，再按应用的输入模式验证一次。例如，使用 Zod 时可调用 `const input = await schema.safeParseAsync(body)`。输入无效时返回 HTTP 400。将 `input.data.message` 传给 `run`，并转发请求的取消信号。根据可信的应用状态确定访问权限和可用控件。

## 可选控件

安装 `zod@^4.5.4` 即可使用 `screenStep`。将可见控件列表提供给模型，并用同一份列表验证模型的提案。

```ts
import { createAgent } from '@agent-inside/core';
import { screenStep } from '@agent-inside/core/context/schema';

const agent = createAgent({ model, tools });
const controls = [{ id: 1, kind: 'open', label: 'Reservation' }] as const;
const turn = await agent.run(request, {
  context: session.shop,
  ephemeral: { controls: [...controls] },
  output: screenStep(controls),
});
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

提案可以修改可见的输入字段或指定一项操作。若没有可用控件，则字段必须为空，操作必须为 null。应用负责显示提案，并在提交时重新检查权限和字段值。

## 餐厅应用中的结构化回复

使用[带类型的输出](structured.md)生成预订卡片。写入预订前仍需执行应用原有的审批和验证流程。

## 使用自定义 HTTP 传输

使用 [HTTP指南](http.md) 处理 JSON 和流式响应。在序列化卡片之前处理未完成的轮次。

## 根据所选记录回答

检查访问权限后加载所选记录。通过 `ephemeral` 仅传入可向模型公开的字段。将私有服务保留在 `context` 中。若工具只能访问该记录，请在宿主中将获授权的服务限定到该记录。
