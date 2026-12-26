---
title: "TypeScript モデルプロバイダー"
sourceRevision: "60e42fb1bcc119c222d20048362be9429661c4cd032fdd34aae1123ca322a459"
---

`createAgent()` では `model` にプロバイダーが返す言語モデルを指定します。必要に応じて、レビュー用のモデルまたは関数を `reviewer` として渡します。Core リファレンスの[モデルの型とレビュアーの選択順](typescript-models.md)を参照してください。

## プロバイダーを切り替える

`id` をプロバイダーで使うモデル ID に置き換えます。

| プロバイダー | 接続方法 |
| --- | --- |
| OpenAI | `openai(id)`（`@ai-sdk/openai`） |
| Anthropic | `anthropic(id)` を `@ai-sdk/anthropic` からインポート |
| Google | `google(id)` を `@ai-sdk/google` からインポート |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js)（`@openrouter/ai-sdk-provider`） |
| Vercel | `gateway(id)` を `ai` からインポート |
| Workers AI | `createOpenAI({ baseURL, apiKey }).chat(id)`（`@ai-sdk/openai`） |
| LiteLLM | `createOpenAI({ baseURL, apiKey }).chat(id)` の接続先を互換エンドポイントに設定 |

`openai(id)` は Responses API を使います。Chat Completions エンドポイントには `openai.chat(id)` を使います。

### エンドポイントの機能を確認する

エンドポイントがツール呼び出し、ファイル形式、型付きの応答に対応することを確認します。[通信テスト](../../test/providers.mjs)では公式 SDK とローカルの応答を使います。

## 判定エンドポイントへの対応

TypeScript では、OpenAI、Google、AI Gateway など、選択式の質問に対応し、判断結果をそのまま取得できる AI SDK v4 の判断モデルが使えます。Claude には通常の言語モデルを使います。

既存の判断サービス向けに、次のアダプターも `reviewer` として渡せます。

| インポート元 | `reviewer` の値 |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` と OpenRouter SDK v1 の Decisions リソースを併用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Workers AI Responses アダプターには Workers AI バインディング、設定済みのゲートウェイ、`@ai-sdk/openai` が必要です。`workersProvider` を `@agent-inside/core/cloudflare` からインポートし、`workersProvider(env.AI, gatewayId, 'gpt-4.1')` を `model` として渡します。生成を OpenAI、レビューを Workers Jev が担当します。

## 独自の判断プロバイダー

[`DecisionProvider`](@agent-inside.core.md#decisionprovider) 関数は入力オブジェクトと任意の `AbortSignal` を受け取り、判断結果に解決される Promise を返します。

| フィールド | 型 | 入出力 | 意味 |
| --- | --- | --- | --- |
| `instructions` | string | 入力 | レビューの指示。 |
| `messages` | LanguageModelV4Prompt | 入力 | レビューする会話。 |
| `criteria` | 文字列のレコード | 入力 | 許可された選択肢とその基準。 |
| `choice` | string または `null` | 出力 | 選択されたキーまたは判定不能を示す値。 |
| `tokens` | number | 任意の出力 | このレビューでの合計使用量。 |
