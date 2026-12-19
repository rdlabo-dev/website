---
title: "Vercel AI Gateway"
sourceRevision: 86618336cf34c96576cf314048d813e5fe43537a1dd90958d72ac39bafbdc7e6
---

[空席検索](../README.md#ask-about-a-table)の `tools` はそのまま使います。AI SDK のエントリーポイントを使って、ゲートウェイ経由で会話を送信します。

`ai@^6.0.191`と`zod@^4.5.4`を使ってコアをインストールしてください。サーバー上に集合`AI_GATEWAY_API_KEY`を設定します。このプリセットでは、明示的なGateway APIキーが使用されます。また、Vercelも含まれています。これにより、有料のリクエストが行われます。OpenRouterやWorkersの資格証明書は必要ありません。

プロバイダーは、複数のリクエストで共有されることがあります。承認された会話のためのツールや手段を作成しましょう。

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { vercelGateway } from '@agent-inside/core/vercel';

const key = process.env.AI_GATEWAY_API_KEY;
if (!key) throw new Error('Set AI_GATEWAY_API_KEY');
const provider = vercelGateway(key);

const agent = createAgent({ model: aiSdk(provider), tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens, turn.usage.cost);
```

サーバーの場合は、サンプルの「venue」を、ユーザーごとに割り当てられる読み取り装置に置き換えます。[その糸を結びつけてください。](../conversations.md#continue-a-thread)は、再び同じユーザーやテナントに割り当てられます。

プリセットされたデータは、`typesafe-ai/jev`から[Vercelの決定内容はAPIです。](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-decisions)までに分類およびレビューが送信されます。AI SDK 6つのハンドルを使って、ツールの呼び出しを行います。デフォルトの階層は、`openai/gpt-6-luna`、`openai/gpt-6.1-terra`、`openai/gpt-6.3-astra`です。`aiSdk(provider, { routine: 'openai/gpt-6.1-terra' })`を使って、ある階層をオーバーライドします。

Gateway が報告する料金には判断と生成の両方が含まれます。もし、どのような料金も利用できず、また、[料金](../usage.md#usage-and-cost)と一致する料金も提供されない場合、そのターンのコストは`null`となります。
