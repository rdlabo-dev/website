---
title: "Python モデルプロバイダー"
sourceRevision: "f20a184f75abce16866ee782ff5ded39b24022b5a1af711e48190d146e96c2e4"
---

`Agent` にはプロバイダーから返されたモデルを `model` として渡します。別のレビュー用オブジェクトを `reviewer` として指定することもできます。[モデルの要件とレビュアーの選択順](python-models.md)はコアのリファレンスを参照してください。

## プロバイダーを作成する

プロバイダー用のヘルパーは `agent_inside.providers` にあります。

| 呼び出し | 必要な入力 | 戻り値 |
| --- | --- | --- |
| `create_openai(client)` | 非同期 OpenAI クライアント | チャットと `decision_model(model)` を備えたプロバイダー。 |
| `create_google(client)` | 非同期 Google クライアント | チャットと `decision_model(model)` を備えたプロバイダー。 |
| `chat(create, model=...)` | Chat Completions の呼び出し可能オブジェクトとモデル ID | チャットアダプター。 |
| `decision(resource, model=...)` | Decisions リソースとモデル ID | 選択肢を判定するレビュアー。 |

## プロバイダーを切り替える

`id` をプロバイダーで使うモデル ID に置き換えます。

| プロバイダー | 接続方法 |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [互換エンドポイント](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | 設定済みの Chat Completions クライアント |
| Workers AI | [アカウント固有の Workers AI エンドポイント](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` 関数は Chat Completions を使います。互換エンドポイントでは、まずクライアントのベース URL と API キーを設定します。

同じアダプターを別の Chat Completions サービスに接続するには、クライアント作成時に API のルート URL を渡します。

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

使用後にクライアントを閉じます。

### エンドポイントの機能を確認する

接続先で関数呼び出しとレビュー応答を検証します。型付き応答には JSON Schema への対応も必要です。ファイル形式、使用量の報告、キャンセルを接続先ごとに確認します。チャット互換でも Decisions エンドポイントがあるとは限りません。

[トランスポートのテスト](../../test/providers.py)では公式 SDK とローカルの応答を使います。

## 判定エンドポイントへの対応

Vercel AI Gateway などの OpenAI 互換 Decisions エンドポイントには `create_openai(client).decision_model(id)` を使います。キャンセルに対応するには非同期クライアントを使います。

## 独自のプロバイダー

### API キーなしでプロバイダーを試す

このオフラインの例ではプロバイダーのアカウントは不要です。決まった質問 1 つだけに答え、提案のレビューはすべて断ります。

```python
from agent_inside import Agent, memory_storage

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

storage = memory_storage()
answer = await Agent(Hours()).run("When do you close?", storage=storage)
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### `generate` と `review` を実装する

| 引数 | 使用するメソッド | 意味 |
| --- | --- | --- |
| `question` | 両方 | 現在のユーザーメッセージ。 |
| `system` | 両方 | この呼び出しに対する指示。 |
| `history` | 両方 | 会話とツールの結果を順に並べたもの。 |
| `files` | 両方、任意 | [添付ファイル](../python/agent.md#attach-images-and-pdfs)。既定では空です。 |
| `tools` | `generate` | 利用可能なツールにはそれぞれ `description` と `inputSchema` があります。`outputSchema` を含むのは読み取りツールだけです。 |
| `output` | `generate`、任意 | 要求する応答のスキーマ。通常のテキストでは省略します。 |
| `proposal` | `review` | 評価する候補。 |
| `description` | `review` | レビュー用の説明。 |
| `brief`, `verdict_request` | 拡張レビュー | 対応している場合の追加コンテキストと判定の指示。 |

対話の各項目には、過去の `call` と `result` の組を並べた `previousReads` が含まれる場合があります。元の質問と一緒に保持し、現在の根拠とは分けて扱います。

実際のプロバイダーに接続するときは該当する呼び出しごとにシステム指示、質問、履歴、[ファイル](../python/agent.md#attach-images-and-pdfs)を転送します。モデルへのリクエストにアプリの非公開データを含めないでください。

| メソッド | 戻り値 |
| --- | --- |
| `generate` | `{"text": "..."}` または `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`。渡されたツールだけを提示します。`output` があれば、そのスキーマに合う JSON を `text` に入れます。 |
| `review` | 提案とその説明について `system` が求める判定。レビューに失敗した場合は `None` を返します。提案が受け入れられても、人の承認が必要な場合は引き続き承認を求めます。 |

各値をその呼び出しの合計トークン数と組にして返します。使用量が不明なら `None` を使います。組み込みアダプターも従来どおり整数または `None` を返します。報告された内訳はエージェントの結果の `result.usage` で確認できます。予算を設定したターンでは必要な使用量を取得できないと処理が停止します。タスクのキャンセルは非同期クライアントを通じて伝播させてください。[プロバイダーのテスト例](../../test/model.py)を参照してください。
