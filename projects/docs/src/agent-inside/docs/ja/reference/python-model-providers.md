---
title: "Python モデルプロバイダー"
sourceRevision: "c866c48428e067a8c7acc70739c7c1467422f4bdf8a4db932ae3e98c2177dbc4"
---

プロバイダーが返したモデルを `Agent` に渡します。同じプロバイダーファクトリーで[ルーターと 3 つのモデル](python-models.md#route-questions-by-difficulty)を作成できます。

## プロバイダーを作成する

プロバイダー用のヘルパーは `agent_inside.providers` にあります。

| 呼び出し | 必要な入力 | 戻り値 |
| --- | --- | --- |
| `create_openai(client)` | 非同期 OpenAI クライアント | モデル ID を受け取り、チャットアダプターを返すファクトリー。 |
| `create_google(client)` | 非同期 Google クライアント | モデル ID を受け取り、チャットアダプターを返すファクトリー。 |
| `chat(create, model=...)` | Chat Completions の呼び出し可能オブジェクトとモデル ID | チャットアダプター。 |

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

エンドポイントごとに関数呼び出し、ファイル形式、使用量の報告、キャンセルへの対応を確認します。型付きの回答には JSON Schema への対応も必要です。専用ルーターには階層と確信度を JSON で返せるテキスト生成機能だけが必要です。

[トランスポートのテスト](../../test/providers.py)では公式 SDK とローカルの応答を使います。

## 独自のプロバイダー

### API キーなしでプロバイダーを試す

この例は決まった 1 つの質問にローカルで回答します。

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### `generate` を実装する

独自プロバイダーでは `Agent.run()` も `Agent.stream()` も `generate` を呼び出します。`stream()` では進捗を追いながら最終回答を待てます。独自プロバイダーの `generate_stream` メソッドは無視されます。下書きをストリーミングするにはストリーミング対応のエンドポイントで組み込みアダプターを使います。

| 引数 | 意味 |
| --- | --- |
| `question` | 現在のユーザーメッセージ、または内部リクエストで処理するテキスト。 |
| `system` | 今回の呼び出しに対する指示。 |
| `history` | 会話とツールの結果を順に並べたもの。 |
| `files` | 任意の[添付ファイル](../python/agent.md#attach-images-and-pdfs)。 |
| `tools` | 各ツールは `description` と `inputSchema` を持ちます。`outputSchema` があるのは読み取りツールだけです。 |
| `output` | 任意の回答スキーマ。 |

対話の各項目には、過去の `call` と `result` の組を並べた `previousReads` が含まれる場合があります。元の質問と一緒に保持し、現在の根拠とは分けて扱います。

渡された指示、質問、履歴、ファイルを転送します。モデルに提示するのは渡されたツールだけです。アプリの非公開データをモデルへのリクエストに含めないでください。

応答と、その呼び出しで使った合計トークン数を組にして返します。使用量が不明なら `None` を使います。

| 応答 | 例 |
| --- | --- |
| テキスト | `{"text": "We close at 8 PM."}` |
| ツール呼び出しの提案 | `{"calls": [{"name": "tables", "args": {"guests": 4}}]}` |
| 分類 | `{"text": '{"tier":"routine","confidence":0.9}'}` |

型付きの回答では `output` のスキーマに合う JSON を `text` に入れます。分類では `system` の指示に従い、階層と確信度を `text` で返します。

報告されたトークン数の内訳は `result.usage` で確認します。予算を設定したターンでは使用量が不明だと次のモデル呼び出しに進めません。タスクのキャンセルは非同期クライアントを通じて伝播させます。[プロバイダーのテスト例](../../test/model.py)を参照してください。
