---
title: "モデルと構造化出力"
sourceRevision: 389830caf3dd45e5fc608fc88312c5e487d3ea7bdad7d540a96313fd289e5a53
---

既定ではモデルが呼び出し案のレビューも行います。ツールには関数呼び出しに対応したモデルを選んでください。この例ではサーバーで `OPENAI_API_KEY` を使います。`run` を呼ぶとモデルの利用料金が発生します。

`python -m pip install agent-inside==0.3.0 openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        model = openai("gpt-4.1")
        agent = Agent(model)
        reply = await agent.run('Translate "dinner" into Japanese.')
        if reply.finish_reason == "completed":
            print(reply.text)

asyncio.run(main())
```

[エージェント](agent.md)の実行とスレッドの実行には同じオプションを指定できます。クライアントを開いた状態で非同期ハンドラーを使います。

## 画像を送信する

アプリから JPEG のバイト列を渡します。画像を受け取れるモデルを選んでください。

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## 型付き応答を要求する

モデルの最終回答には `output` を使います。ツールの結果スキーマはサービスのデータを記述します。幅広いモデルで使えるように、すべてのフィールドを必須とし、追加プロパティを許可しないオブジェクトを使ってください。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

`files` と `output` は同じ呼び出しで併用できます。出力を使う前に中断の有無を確認します。処理記録はサービスから返り、再生成は発生しません。型付き応答が無効な場合は残り予算内で回答だけを 1 回再試行します。無効な回答は保存されません。JSON として有効でも、内容が事実と異なる場合があります。

## 複数のファイルを送信する

画像、音声、文書を順番にまとめて渡します。MIME タイプとバイト列のペアを使います。

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。Chat Completions アダプターは画像、WAV、MP3、PDF を送信します。Google アダプターはリクエストにバイト列を埋め込みます。プロバイダーの制限も引き続き適用されます。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

## 接続を切り替える

エージェントが存在する間はプロバイダーのクライアントを開いたままにします。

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

## 1 ターンだけアプリの情報を渡す

非公開のサービスや権限は `context` に保持します。現在の選択内容をモデルに見せるには、必要な公開フィールドだけを渡します。

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

| 目的 | 渡すもの |
| --- | --- |
| 信頼できるルールをモデルに伝える | `instructions`。例は `"Quote in JPY"` |
| 今回のリクエスト用にデータを共有する | `ephemeral`。現在の店舗情報など |
| `agent.run()` に独自の会話履歴を渡す | `prior`。`[["Dinner?", "How many guests?"]]` のような順序付きのペア |

`instructions` を含む指示はシリアライズ後に 64 KiB 以内に収めます。画面データと過去の会話は合わせて 16 KiB が上限です。ツール定義を含むモデルリクエスト全体も、ファイル添付前の時点で 64 KiB 以内に収める必要があります。生成とレビューの両方からこれらの情報を参照できます。ストレージはフィールドを履歴にコピーしませんが、回答や提案に同じ情報が含まれることがあります。スレッドと HTTP はそれぞれ独自の履歴を使います。`instructions` と `ephemeral` はサーバー側の `handle` 呼び出しで設定します。クライアントのリクエストボディからは設定できません。

## 別のレビュアーを選ぶ

既存の `model` と `tools` を使い、2 つ目のモデルを `reviewer` として渡します。両モデルはターンの予算を共有します。レビュアーには指定された引数の説明が見え、複数ツールを使う検索では許可された他の読み取りの名前とフィールド名も見えます。変更には引き続き人による承認が必要です。Google では `google-genai` をインストールします。

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

テキストのレビューには判定専用のモデルを使えます。エージェントが質問を渡して回答を検証します。エージェントの実行中はクライアントのコンテキストを開いたままにします。

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Vercel AI Gateway を含む OpenAI 互換の Decisions エンドポイントには `openai.decision_model(id)` を使います。キャンセルに対応するには非同期クライアントを使います。レビューが未完了または拒否された場合、モデルを切り替えずにそのターンを停止します。

選択式の判定サービスは添付ファイルをレビューできません。テキスト専用の判定サービスでツールが 1 つでも見える場合、SDK は生成前にファイル入力を拒否します。ツールを使わないファイル付きの質問は可能です。渡す形式すべてに対応したレビュアーを選んでください。独自の接続では `generate` と `review` を実装します。[モデルのテスト](../../test/model.py)を参照してください。
