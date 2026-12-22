---
title: "Python を始める"
sourceRevision: cfef100b9ba2f6a62659285da1efa0a668f967b68b19b8660581a4a90ba9cf37
---

4 人分の夕食代を計算し、`total` をチャットや MCP でも使ってみましょう。

## 自分の関数をラップする

wheel は Linux（glibc 2.17 以上、x86-64 と arm64）、macOS arm64、Windows x86-64 の標準 CPython 3.12 以上に対応しています。仮想環境を使ってください。コードを `lookup.py` として保存し、`python lookup.py` を実行します。

```sh
python -m pip install agent-inside==0.3.0
```

```python
from agent_inside import tool

@tool()
def total(guests: int) -> int:
    """Dinner price in yen"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return guests * 5000

print(total(4))
```

**20000** と表示されます。アプリからはモデルを介さずにこの[読み取りツール](../concepts/tools.md)を呼べます。

## チャットで質問する

[Playground でチャットを試してみましょう](https://docs.rdlabo.dev/projects/agent-inside/playground/)。モックモデルなら API キーは不要です。

この検索で有料モデルを使うには、サーバーに `OPENAI_API_KEY` を設定し、検索処理のファイルに次の例を追記します。

`python -m pip install openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"), tools=[total])
        reply = await agent.run("What would dinner for four cost in yen?")
        if reply.finish_reason != "completed":
            raise RuntimeError(reply.finish_reason)
        print(reply.text)

asyncio.run(main())
```

ファイルを再実行します。回答には 20,000 円と示されるはずです。表現はモデルが決めます。追加の質問をするには `thread = agent.thread()` で始め、各ターンで `await thread.run(question)` を使います。[エージェントループの仕組み](../concepts/agent-loop.md)を参照してください。これらの呼び出しはクライアントのブロック内で行います。[共有ストレージを使う](../concepts/agent-loop.md#choose-a-conversation-lifetime)と、リクエストをまたいでスレッドを開き直せます。

## 同じ検索を MCP で公開する

[元の検索処理](#wrap-your-own-function)から始め、サーバーの読み込み時に有料のモデル呼び出しが発生しないようチャットのブロックを除きます。今回は公開料金なので `@tool()` を `@tool(enabled=True)` に変更します。非公開ツールでは、認証済みの呼び出し元の権限を確認する必要があります。検索処理のファイルにサーバー設定を追記してください。

`python -m pip install "agent-inside[mcp]==0.3.0"`

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("dinner", version="1", tools=[total], allowed_hosts=["example.org"])
```

`example.org` を自分のホストに置き換え、`app` を ASGI アプリとしてマウントします。エンドポイントを公開する前に[リクエストを認証](mcp.md)してください。MCP クライアントから `total` を `{"guests": 4}` で呼び出すと 20,000 円が返ります。

## 変更を承認・復旧する

[予約ツール](../../test/booking.py)から始めます。[変更のプレビュー、承認の依頼、失われた応答の復旧](drafts.md#from-a-question-to-a-confirmed-change)を試しましょう。書き込みの確認にはサービスの処理記録を使います。

## 既存のサーバーを使う

`agent.handle` を HTTP リクエスト用の ASGI ハンドラーとしてマウントします。非公開ツールでは、リクエストごとにログイン中のユーザーのコンテキストを渡します。JSON とストリーミングの応答については [ASGI の例](../../test/app_http.py)を参照してください。

POST で JSON を送信します。進捗イベントを受け取るには `text/event-stream` を指定します。ハンドラーは `Accept` の重みを使い、既定では JSON を選択します。どちらの形式も受け入れられない場合はエージェントの実行前に 406 を返します。

## Python の型を再利用する

公開する結果を戻り値の型注釈で宣言します。[予約の例](../../test/booking.py)では処理記録に `TypedDict` を使います。ホストの `context` はキーワード専用引数にして、モデルが渡す引数に含まれないようにします。

## 次のステップ

- [既存フォームで変更案を作成・編集・承認する](drafts.md)
- [モデルへの接続、ファイル、型付き応答](models.md)
- [MCP を保護し、変更を承認する](mcp.md)
- [結果をページ単位で取得し、会話の制限を理解する](../../BUILD.md#paging-and-conversation-limits)
- [HTTP でチャットを提供する](../../BUILD.md#app-http-endpoint)
- [以前の SDK との違い](migration.md)
