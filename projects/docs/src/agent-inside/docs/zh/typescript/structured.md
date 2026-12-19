---
title: "开始结构化对话"
sourceRevision: d98246f60d31c6ddcde51dab7358d5f5bcb86180732d363bd2786c8b35011291
---

对于文本和输入结果使用相同的智能体。在需要特定形状的运行中设置 `output`。参见 [库存示例](../../examples/typescript/structured.ts)。

```ts
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const agent = createAgent({ model, tools });
const output = z.strictObject({ message: z.string(), options: z.array(z.string()) });
const turn = await agent.run('Which tables are available?', { output });
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

### 回复语言与选项

使用用户的语言显示文本，在结构中表达对选择的限制，使用[screenStep](screen.md#optional-controls)来限制提案仅限于当前控件。

### 连接查询与自定义回复

只需注册一次 [工具](tools.md)，每次运行时在 `context` 中提供获授权的服务。渲染前检查 [运行结果](invocation.md#get-a-typed-result)。仅凭有效卡片不能确认预订。
