---
title: "OpenAI 互換の Chat Completions"
sourceRevision: b4c31278096f8ddb35c85584f9f3395984f700781ad51bf79b2e1a906a30d0bc
---

[空席検索](../README.md#ask-about-a-table)の `tools` をスコープに残し、モデルの接続先を自分のエンドポイントに置き換えます。

関数呼び出し、強制的な関数選択、並列呼び出し制御をサポートするテキストモデルを接続してください。信頼できるAPIルートを提供してください。そのバージョンも含めてです。アダプターは、`/chat/completions`を末尾に付加します。リモートサービスには、HTTPSを使用してください。この例では、実行すると、有料のリクエストが送信されます。

```ts
import { createAgent } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';

const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  model: process.env.OPENROUTER_MODEL!,
});
const agent = createAgent({ model, tools });
const result = await agent.run('A table for four tonight?');
console.log(result.finishReason, result.text, result.usage.totalTokens);
```

TypeScriptアダプターは、fetch機能や、既存の直接プロバイダーコントラクトを使用しています。AI SDKやOpenRouterのクライアントは必要ありません。

- すべての世代において、設定されたモデルが使用されます。レビュー作成の際には、同じエンドポイントに対して別々のリクエストを送信します。オプションで設定可能な`reviewer`モデルでは、TypeScriptのルーティング決定も処理されます。各決定に必要な証拠を受け取るのです。
- TypeScriptは、最終的な返信を行うために、特定の機能を使用しています。エージェントの実行時処理では、デスパーチングや認証の処理が行われます。レビュアーの評価が、その作品を承認するものではありません。
- リクエストは非ストリーミング形式で送信されます。TypeScriptは、中止信号を送信し、出力制限が設定されている場合には`max_completion_tokens`を使用します。エンドポイントは、そのフィールドをサポートしている必要があります。そうすることで、制限を適用することができます。
- 使用例としては、生成やレビューが含まれます。欠落している数値や価格があると、合計がわからなくなってしまいます。このアダプターでは、価格カタログをダウンロードすることはありません。
- エージェントの完了理由に関するチェックを保持しておきましょう。`finish_reason: "tool_calls"`を持つ個々のモデル応答は、中間的な段階に過ぎません。

## レビュー担当を選ぶ

モデルは接続に設定します。レビューのエンドポイントには質問、会話、根拠が渡る可能性があります。このデータの受け取りを許可されたエンドポイントだけを使います。

### 独立したレビュー担当の移行

レビューだけを第 2 の直接接続プリセットに振り分けるには、`createAgent` の呼び出し前に接続を合成します。分類は主接続で行います。

```js
const main = primary(primary.models);
const judge = secondary(secondary.models);
const model = {
  ...main,
  models: primary.models,
  jev: input => input.questions.review ? judge.jev(input) : main.jev(input),
};
const agent = createAgent({ model, tools });
```

分類が必要な場合は、`decide`を`defineProvider`に変換するか、直接`{ models, jev, transport }`を接続してください。内蔵されている接続を拡張したり、その`jev`をラップしたり、置き換えたりすることで、内蔵されているルーティングポリシーが保持されます。もし、以前に`jev`をそのように置き換えて分類を強制した場合は、代わりに`decide`として登録してください。

レビューは、独立して行われます。判定がない場合に承認とみなしてはいけません。

サーバー側の診断を行うには、`result.usage.calls`を段階ごとに調査する必要があります。失敗には、`failure`や`retryAfterMs`が含まれます。遅延は単なる情報提供に過ぎず、全体の処理を再試行することを許可するわけではありません。応答を表示する前に、端末の状態を確認してください。
