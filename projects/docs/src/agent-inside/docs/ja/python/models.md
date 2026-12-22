---
title: "モデル · Python"
sourceRevision: 28241c43a8ec656128675b38002f87a0d2e23c8e30a6df17b2e81715dcf32d81
---

ツールには関数呼び出しに対応したモデルを使います。既定では同じモデルが呼び出し案をレビューします。

## モデルに接続する

サーバーに `OPENAI_API_KEY` を設定します。`openai` と `agent-inside` を一緒にインストールします。非同期ハンドラーを使い、エージェントの使用中はクライアントを開いたままにします。この例では既存の `tables` ツールを使います。`ask` を呼ぶと有料のリクエストが発生します。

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
| OpenAI | `openai(id)` |
| Anthropic | [互換エンドポイント](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(client)` でプロバイダーを作成し、`google(id)` を呼び出す |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 設定済みの Chat Completions クライアントを使う |
| Workers AI | [Workers AI のアカウントエンドポイント](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` は Chat Completions を使います。互換エンドポイントでは、まずクライアントのベース URL と API キーを設定してください。LiteLLM の `acompletion` のように単独で呼べる関数では、`chat` を `agent_inside.providers` からインポートします。

対応機能はモデルとエンドポイントによって異なります。[トランスポートのテスト](../../test/providers.py)では公式 SDK とローカルの応答を使います。

## 別のレビュアーを選ぶ

呼び出し案を確認するために、2 つ目のモデルを `reviewer` として渡します。このモデルはターンの予算を共有し、引数の説明を参照できます。複数ツールを使う検索では、許可された他の読み取りの名前とフィールドも参照できます。変更には引き続き[人による承認](../concepts/approval.md)が必要です。Google では `google-genai` をインストールします。

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

### 判定モデル

判定専用モデルでテキストをレビューできます。エージェントが質問を渡し、回答を検証します。エージェントの実行中はクライアントのコンテキストを開いたままにします。

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Vercel AI Gateway を含む OpenAI 互換の Decisions エンドポイントには `openai.decision_model(id)` を使います。キャンセルに対応するには非同期クライアントを使います。レビューが未完了または拒否された場合、モデルを切り替えずにそのターンを停止します。

テキスト専用の選択式判定サービスは添付ファイルをレビューできません。ツールが見える場合、SDK は生成前にファイルを拒否します。ファイル形式に対応したレビュアーを選ぶか、ツールなしで質問してください。独自の接続では `generate` と `review` を実装します。[モデルのテスト](../../test/model.py)を参照してください。
