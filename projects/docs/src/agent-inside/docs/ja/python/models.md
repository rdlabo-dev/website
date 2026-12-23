---
title: "モデル · Python"
sourceRevision: c9a902ed3c5a2ec94c3d730b387ba5f00bf3e8d4fa0a08ed71fb2e8536463877
---

ツールには関数呼び出しに対応したモデルを使います。既定では同じモデルが呼び出し案をレビューします。

## モデルに接続する

サーバーに `OPENAI_API_KEY` を設定します。`openai` を `agent-inside` と一緒にインストールします。この例では既存の `tables` ツールを使います。`ask` を呼び出すと料金が発生します。

```python
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def ask(question):
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        return await agent.run(question)
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[ファイルと型付き応答](inputs.md) · [リクエストのコンテキスト](../guides/context.md)

## 接続を切り替える

| プロバイダー | 接続 |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [互換エンドポイント](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 設定済みの Chat Completions クライアントを使う |
| Workers AI | [Workers AI のアカウントエンドポイント](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` は Chat Completions を使います。互換エンドポイントでは、まずクライアントのベース URL と API キーを設定してください。LiteLLM の `acompletion` のように単独で呼べる関数では、`chat` を `agent_inside.providers` からインポートします。

対応機能はモデルとエンドポイントによって異なります。[トランスポートのテスト](../../test/providers.py)では公式 SDK とローカルの応答を使います。

## 別のレビュアーを選ぶ

Google で呼び出し案をレビューするには `google-genai` をインストールし、`GEMINI_API_KEY` を `OPENAI_API_KEY` と併せて設定します。この例では既存の `tables` ツールを使います。`ask` を呼び出すと料金が発生します。

```python
from openai import AsyncOpenAI
from google import genai
from agent_inside import Agent
from agent_inside.providers import create_google, create_openai

async def ask(question):
    async with AsyncOpenAI() as client, genai.Client().aio as gemini:
        model = create_openai(client)("gpt-4.1")
        google = create_google(gemini)
        reviewer = google("gemini-2.5-flash")
        agent = Agent(model, reviewer=reviewer, tools=[tables])
        return await agent.run(question)
```

レビューもターンの予算を消費します。レビュアーには引数の説明が渡されます。複数ツールでの照会では、許可された他の読み取りの名前とフィールドも渡されます。既定では、変更には引き続き[人による承認](../guides/approval.md)が必要です。

### 判定モデル

テキストのレビューには、上記の `reviewer` への代入を `reviewer = google.decision_model("gemini-decision-2")` に置き換えます。エージェントが質問を用意し、回答を検証します。

Vercel AI Gateway を含む OpenAI 互換の Decisions エンドポイントには `create_openai(client).decision_model(id)` を使います。キャンセルに対応するには非同期クライアントを使います。レビューが未完了または拒否された場合、モデルを切り替えずにターンを停止します。

テキスト専用の選択式判定サービスは添付ファイルをレビューできません。ツールが見える場合、SDK は生成前にファイルを拒否します。ファイル形式に対応したレビュアーを選ぶか、ツールなしで質問してください。独自の接続では `generate` と `review` を実装します。[モデルのテスト](../../test/model.py)を参照してください。
