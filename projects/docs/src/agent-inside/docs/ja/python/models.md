---
title: "モデル · Python"
sourceRevision: a545e25fb84fa9c2145dbc66930fc9de9f48468ef11d701b65c32b1502de69ed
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

同じアダプターで Chat Completions サービスに接続するには、クライアントの作成時にそのサービスの API ルートを渡します。

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

使用後はクライアントを閉じます。接続先のエンドポイントで関数呼び出しとレビューの応答を確認します。型付き回答には JSON スキーマへの対応も必要です。接続ごとにファイル形式、使用量、キャンセルを確認してください。互換性のあるチャットルートだけでは Decisions エンドポイントは利用できません。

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

テキスト専用の選択サービスは添付ファイルをレビューできません。モデルから見えるツールがある場合、SDK は生成前にファイルを拒否します。形式に対応したレビュアーを選ぶか、ツールなしで質問してください。

プロバイダー用のヘルパーは `agent_inside.providers` にあります。

| 呼び出し | 必要な入力 | 戻り値 |
| --- | --- | --- |
| `create_openai(client)` | 非同期 OpenAI クライアント | チャットと `decision_model(model)` を備えたプロバイダー。 |
| `create_google(client)` | 非同期 Google クライアント | チャットと `decision_model(model)` を備えたプロバイダー。 |
| `chat(create, model=...)` | Chat Completions の呼び出し可能オブジェクトとモデル ID | チャットアダプター。 |
| `decision(resource, model=...)` | Decisions リソースとモデル ID | 選択肢を判定するレビュアー。 |

## 独自の接続を実装する

| 引数 | 使用するメソッド | 意味 |
| --- | --- | --- |
| `question` | 両方 | 現在のユーザーメッセージ。 |
| `system` | 両方 | この呼び出しに対する指示。 |
| `history` | 両方 | 会話とツールの結果を順に並べたもの。 |
| `files` | 両方、任意 | [添付ファイル](inputs.md#files)。既定では空です。 |
| `tools` | `generate` | 利用できるツールの定義。 |
| `output` | `generate`、任意 | 要求する応答のスキーマ。通常のテキストでは省略します。 |
| `proposal` | `review` | 評価する候補。 |
| `description` | `review` | レビュー用の説明。 |
| `brief`, `verdict_request` | 拡張レビュー | 対応している場合の追加コンテキストと判定の指示。 |

このオフラインの例ではプロバイダーのアカウントなしで SDK を試せます。決まった質問 1 つだけに答え、提案のレビューはすべて断ります。

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 pm."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 pm."
```

実際に接続するときは、該当する呼び出しごとに、渡されたシステム指示、質問、履歴、[ファイル](inputs.md#files)を転送します。モデルへのリクエストにアプリの非公開コンテキストを含めないでください。

| メソッド | 返す内容 |
| --- | --- |
| `generate` | `{"text": "..."}` または `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`。渡されたツールだけを提示します。`output` があれば、そのスキーマに合う JSON を `text` に入れます。 |
| `review` | 提案とその説明について `system` が求める判定。レビューに失敗した場合は `None` を返します。提案が受け入れられても、人の承認が必要な場合は引き続き承認を求めます。 |

各値と、その呼び出しの合計トークン数をペアで返します。使用量が不明なら `None` を使います。予算を設定したターンでは、必要な使用量を取得できないと処理が停止します。非同期クライアントを介してタスクのキャンセルが伝わるようにしてください。[スクリプトで動作を定義したプロバイダーの例](../../test/model.py)を参照してください。
