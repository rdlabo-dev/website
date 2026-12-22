---
title: "モデル · TypeScript"
sourceRevision: e639deee34d257d7a4dd016117b860953f7d9fae6ac79a97c14e78bf76cffc5e
---

ツールには関数呼び出しに対応したモデルを使います。既定では同じモデルが呼び出し案をレビューします。

## モデルに接続する

サーバーに `OPENAI_API_KEY` を設定します。`@ai-sdk/openai@4` と `@agent-inside/core` を一緒にインストールします。この例では既存の `tables` ツールを使います。

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[ファイルと型付き応答](inputs.md) · [リクエストのコンテキスト](../guides/context.md)

## 接続を切り替える

AI SDK の `LanguageModelV4` モデルを使います。

| プロバイダー | 接続 |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `anthropic(id)` を `@ai-sdk/anthropic` からインポート |
| Google | `google(id)` を `@ai-sdk/google` からインポート |
| OpenRouter | [Playground のプロバイダー](../../playground) |
| Vercel | `gateway(id)` を `ai` からインポート |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | 設定済みの互換エンドポイントを使う |

`openai(id)` は Responses API を使います。Chat Completions エンドポイントには `openai.chat(id)` を使います。

対応機能はモデルとエンドポイントによって異なります。[トランスポートのテスト](../../test/providers.mjs)では公式 SDK とローカルの応答を使います。

## 別のレビュアーを選ぶ

呼び出し案を確認するために、2 つ目のモデルを `reviewer` として渡します。このモデルはターンの予算を共有し、引数の説明を参照できます。複数ツールを使う検索では、許可された他の読み取りの名前とフィールドも参照できます。変更には引き続き[人による承認](../concepts/approval.md)が必要です。Google では `@ai-sdk/google` をインストールします。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

### 判定モデル

テキストのレビューには判定専用のモデルを使えます。エージェントが質問を渡して回答を検証します。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript は、選択式の質問に対応し、判定の元の応答を公開する AI SDK v4 の判定モデルを受け付けます。OpenAI、Google、AI Gateway などが該当します。Claude では通常の言語モデルを使ってください。レビューが未完了または拒否された場合、モデルを切り替えずにそのターンを停止します。

既存の TypeScript 接続では次のアダプターも使えます。

| インポート元 | `reviewer` として渡す値 |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` と OpenRouter SDK v1 の Decisions リソースを併用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Workers AI のバインディングと設定済みのゲートウェイを使う場合は、Responses アダプター用に `@ai-sdk/openai` をインストールします。`workersProvider` を `@agent-inside/core/cloudflare` からインポートし、`workersProvider(env.AI, gatewayId, 'gpt-4.1')` を `model` として渡します。これで OpenAI による生成と Workers Jev によるレビューを組み合わせます。`reviewer` を明示的に指定すると、この選択を上書きします。

テキスト専用の選択式判定サービスは添付ファイルをレビューできません。ツールが見える場合、SDK は生成前にファイルを拒否します。ファイル形式に対応したレビュアーを選ぶか、ツールなしで質問してください。独自の接続では AI SDK の `doGenerate` メソッドを実装します。
