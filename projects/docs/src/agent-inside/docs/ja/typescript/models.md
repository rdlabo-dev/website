---
title: "モデル · TypeScript"
sourceRevision: 3c2836fa9699280c6b26b77ba8575695c60f7a8ac357d7fe1b3ee53144be6566
---

ツールには関数呼び出しに対応したモデルを使います。既定では同じモデルが呼び出し案をレビューします。

## モデルに接続する

サーバーに `OPENAI_API_KEY` を設定します。`@ai-sdk/openai` と `@agent-inside/core` を一緒にインストールします。この例では既存の `tables` ツールを使います。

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

Google で呼び出し案をレビューするには `@ai-sdk/google` をインストールし、`GOOGLE_GENERATIVE_AI_API_KEY` を `OPENAI_API_KEY` と併せて設定します。この例では既存の `tables` ツールを使います。

```ts
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'
import { google } from '@ai-sdk/google'

const model = openai('gpt-4.1')
const reviewer = google('gemini-2.5-flash')
const agent = createAgent({ model, reviewer, tools: { tables } })
```

レビューもターンの予算を消費します。レビュアーには引数の説明が渡されます。複数ツールでの照会では、許可された他の読み取りの名前とフィールドも渡されます。既定では、変更には引き続き[人による承認](../guides/approval.md)が必要です。

### 判定モデル

テキストのレビューには、上記の `reviewer` への代入を `const reviewer = google.decisionModel('gemini-decision-2')` に置き換えます。エージェントが質問を用意し、回答を検証します。

TypeScript は、選択式の質問に対応し、判定の元の応答を公開する AI SDK v4 の判定モデルを受け付けます。OpenAI、Google、AI Gateway などが該当します。Claude では通常の言語モデルを使ってください。レビューが未完了または拒否された場合、モデルを切り替えずにそのターンを停止します。

既存の TypeScript 接続では次のアダプターも使えます。

| インポート元 | `reviewer` として渡す値 |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` と OpenRouter SDK v1 の Decisions リソースを併用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Workers AI のバインディングと設定済みのゲートウェイを使う場合は、Responses アダプター用に `@ai-sdk/openai` をインストールします。`workersProvider` を `@agent-inside/core/cloudflare` からインポートし、`workersProvider(env.AI, gatewayId, 'gpt-4.1')` を `model` として渡します。これで OpenAI による生成と Workers Jev によるレビューを組み合わせます。`reviewer` を明示的に指定すると、この選択を上書きします。

テキスト専用の選択式判定サービスは添付ファイルをレビューできません。ツールが見える場合、SDK は生成前にファイルを拒否します。ファイル形式に対応したレビュアーを選ぶか、ツールなしで質問してください。独自の接続では AI SDK の `doGenerate` メソッドを実装します。

### 独自の判定プロバイダー

`DecisionProvider` は入力オブジェクトと任意の `AbortSignal` を受け取ります。判定を含む Promise を返してください。

| フィールド | 型 | 入出力 | 意味 |
| --- | --- | --- | --- |
| `instructions` | string | 入力 | レビューの指示。 |
| `messages` | LanguageModelV4Prompt | 入力 | レビューする会話。 |
| `criteria` | 文字列のレコード | 入力 | 許可された選択肢とその基準。 |
| `choice` | string または `null` | 出力 | 選択されたキーまたは判定不能を示す値。 |
| `tokens` | number | 任意の出力 | このレビューでの合計使用量。 |
