---
title: "TypeScript モデルプロバイダー"
sourceRevision: "efeec42f171928d70b81b16a310e6bc6fd8d65f5ee90513739f9a21e554f6e21"
---

`createAgent()` の `model` にはプロバイダーが返した言語モデルを設定します。同じプロバイダーファクトリーで[ルーターと 3 つのモデル](typescript-models.md#route-questions-by-difficulty)を作成できます。

## プロバイダーを切り替える

`id` をプロバイダーで使うモデル ID に置き換えます。

| プロバイダー | 接続方法 |
| --- | --- |
| OpenAI | `openai(id)`（`@ai-sdk/openai`） |
| Anthropic | `anthropic(id)` を `@ai-sdk/anthropic` からインポート |
| Google | `google(id)` を `@ai-sdk/google` からインポート |
| OpenRouter | [`createOpenRouter({ apiKey })(id)`](../../playground/run.js)（`@openrouter/ai-sdk-provider`） |
| Vercel | `gateway(id)` を `ai` からインポート |
| Workers AI バインディング | `@agent-inside/core/cloudflare` の `workersProvider(env.AI, gatewayId, id)` |
| Workers AI 互換エンドポイント | `@ai-sdk/openai` の `createOpenAI({ baseURL, apiKey }).chat(id)` |
| LiteLLM | `createOpenAI({ baseURL, apiKey }).chat(id)` の接続先を互換エンドポイントに設定 |

`openai(id)` は Responses API を使います。Chat Completions エンドポイントには `openai.chat(id)` を使います。

Workers AI バインディングのアダプターは設定済みのゲートウェイ経由で Responses API を使います。`@ai-sdk/openai` をインストールし、Workers AI バインディングとゲートウェイ ID を指定して、`gpt-4.1` などの OpenAI モデル ID を使います。

### エンドポイントの機能を確認する

各エンドポイントでツール呼び出し、ファイル形式、使用量の報告、型付き回答への対応を確認します。専用ルーターには階層と確信度を JSON で返せるテキスト生成機能だけが必要です。[通信テスト](../../test/providers.mjs)は公式 SDK とローカルの応答を使います。
