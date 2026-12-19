---
title: "構造化された会話を開始する"
sourceRevision: d98246f60d31c6ddcde51dab7358d5f5bcb86180732d363bd2786c8b35011291
---

テキストと型付き結果には同じエージェントを使い、特定の形式が必要な実行に `output` を指定します。[在庫の例](../../examples/typescript/structured.ts)をご覧ください。

```ts
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const agent = createAgent({ model, tools });
const output = z.strictObject({ message: z.string(), options: z.array(z.string()) });
const turn = await agent.run('Which tables are available?', { output });
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

### 応答言語と選択肢

表示テキストにはユーザーの言語を使います。選択肢の制約をスキーマで表現し、[screenStep](screen.md#optional-controls) で提案を現在のコントロールに限定します。

### 読み取りと独自の応答を組み合わせる

[ツール](tools.md)は一度登録し、実行ごとに `context` で認可済みサービスを渡します。表示前に[実行結果](invocation.md#get-a-typed-result)を確認します。カードが有効でも予約の確定は保証されません。
