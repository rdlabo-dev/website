---
title: "OpenRouter"
sourceRevision: 0ecfcead85166b83f63ca22ed7abcb3f1f8c4eaa0fddfda388c4bd7dc3dab4e8
---

[空席検索](../README.md#ask-about-a-table)では、直接接続用のアダプターで生成とレビューの両方を処理できます。判断を別のモデルに任せるには次のように設定します。

[AI SDK プロバイダー](https://github.com/OpenRouterTeam/ai-sdk-provider)は、回答の生成を行うためのハンドルです。[クライアントの決定](https://openrouter.ai/typesafe/jev-1.14)は、ルーティングやレビューを行うためにJevを使用しています。サーバー上で、両方を設定してください。

具体的な例としては、サーバー上で`OPENROUTER_API_KEY`と`OPENROUTER_MODEL`を使用し、有料のリクエストを送信するというものです。ループ内のLog`turn.usage`を使用して、各ターンを確認します。

AI SDKのプリセットでは、デフォルトの階層は`openai/gpt-6-luna`、`openai/gpt-6.1-terra`、`openai/gpt-6.3-astra`です。Jevは、この問題や、最近の動向について考察している。各コールは、実行前のチェックや実行後の処理など、独自の使用状況を返します。

カスタムの認証情報や締切日、または別のエンドポイントが必要な場合は、自分のクライアントを使って接続を構築してください。

```js
import { openRouterProvider } from '@agent-inside/core/openrouter';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { OpenRouter } from '@openrouter/sdk';

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY');
const chat = createOpenRouter({ apiKey });
const client = new OpenRouter({ apiKey });
const provider = openRouterProvider(chat, client.alpha.decisions);
```

`openRouterJev`は、`typesafe/jev-1.14`に設定されます。このアプリは、公式のクライアントが提供する`alpha.decisions`リソースを受け入れます。そのため、アプリは認証やタイムアウトの処理、そしてSDKの更新を行います。アルファエンドポイントは、チャットとは独立して変動することがあります。Jevは、モデルが見ることができるコンテキストを受け取り、そのコンテキストに基づいて、どのような行動や返答を取るべきかを決定します。どちらのサービスにも許可されているデータのみを公開してください。

OpenRouterがすべてのサンプルのコストを報告すると、`usage.cost`がそれらを合計します。料金の報告がない場合、対象モデルについては既定のカタログが推定値を提供します。任意の [料金](../usage.md#usage-and-cost) で Jev などの不足を補います。Set `openRouter(key, { pricing: false })`を設定すると、カタログリクエストがスキップされます。[turn.finishReason](../api.md#completion-and-recovery)を確認し、生成が失敗しても、観測された使用状況を記録してください。

[OpenRouter 用の Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/usage/providers/openrouter/)を使用していますか？チャットプロバイダーの`baseURL`を、ゲートウェイのOpenRouterエンドポイントに設定してください。Decisionsクライアントは、依然として独自のリクエストを個別に送信しています。
