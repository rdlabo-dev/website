---
title: Python
sourceRevision: b5741c6bf44e1b8aa8365f7e140738169c326873f4f02be7e87d86297ceab98e
---

「今夜、4 人で入れますか？」と尋ねると、モデルが Python 関数を呼び出します。型ヒントで入力を、docstring で呼び出すタイミングを伝えます。

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) で **Python** と **Mock model** を選びます。**5 guests** を選ぶと、空席のある時間が 20 時だけに絞られます。インストールも API キーも不要です。

## 空席を問い合わせる

Linux（x86_64、arm64）、macOS arm64、Windows x86_64 のいずれかで CPython 3.12 以降を使います。

```sh
# Rust をインストールし、リポジトリのルートで実行
python -m pip install './sdk/python[chat]'
```

サーバーで `OPENROUTER_API_KEY` と `OPENROUTER_MODEL` を設定し、関数を指定でき、`parallel_tool_calls` に対応するモデルを選びます。**生成とレビューの両方に料金がかかります。**

保存先: `first.py` → `python first.py`

```python
import asyncio
import os
from agent_inside import Agent
from agent_inside.providers import openai_compatible

def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    if guests > 6:
        return []
    return ["7 pm", "8 pm"] if guests <= 4 else ["8 pm"]

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
agent = Agent(model=model, tools=[tables])

async def main():
    thread = agent.start_thread()
    for question in ("A table for four tonight?", "For six?"):
        result = await thread.run(question)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)

asyncio.run(main())
```

4 人なら 19 時か 20 時、6 人なら 20 時だけです。回答の表現は変わります。`guests <= 4` を `guests <= 6` に変えると、どちらも同じ時間を選べます。

2 回目の質問では、[スレッド](conversations.md)に残っている最初のやり取りを使います。

次に「明日 6 人なら？」と尋ね、今夜の空席しか分からないと説明し、明日の空席を断定しないことを確認します。[レビューの仕組み](../architecture.md#the-turn-loop)

## アプリに組み込む

例を[呼び出し元の権限に応じた検索](tools.md)に替え、[会話](conversations.md)は利用者ごとに分けます。外部アシスタントにも [MCP](mcp.md) で検索を提供できます。

画面に表示するには、[型付きの結果](api.md#agenthandle)を JSON または SSE で返します。

検索だけでは席を確保できません。予約の変更には[承認](confirmation.md)を求めます。
