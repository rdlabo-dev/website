---
title: "ツール · Python"
sourceRevision: 020c57ddee0acda307d534937c73b4e7506341882847bcbc497cc4eedabcde14
---

読み取りツールは直接呼び出せる関数です。別の呼び出し元から使えるようにするには、同じ関数を[エージェント](agent.md)や [MCP サーバー](mcp.md)に渡します。

```sh
python -m pip install agent-inside==0.3.0
```

wheel は Linux（glibc 2.17 以上、x86-64 または arm64）、macOS arm64、Windows x86-64 の標準 CPython 3.12 以上に対応します。

## 読み取り

このコードを `lookup.py` として保存し、`python lookup.py` を実行します。モデルも API キーも不要です。

<!-- quickstart -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

times = tables(4)
print(", ".join(times))  # 19:00, 20:00
```

4 人で検索すると 2 つの時間帯が返ります。6 人の場合、`tables(6)` が返すのは `["20:00"]` だけです。

## @tool()

関数名がチャットと MCP でのツール名になります。

| 定義 | 役割 |
| --- | --- |
| docstring | ツールをいつ使うかモデルに伝えます。 |
| パラメーターの型注釈 | 呼び出し元が渡す引数を検証します。 |
| 戻り値の型注釈 | 公開する結果を検証します。 |
| 関数本体 | 検証済みの引数でサービスを呼び出します。 |
| `enabled` | 呼び出し元ごとに[アクセスを制御](#context-and-permissions)します。 |

## スキーマ

レコードでは [TypedDict](../../test/tools.py) を使うと、非公開のメモを除外しながら空き時間と料金を公開できます。

呼び出し元の `context` はキーワード専用引数にします。SDK がモデルの引数とは別に渡します。

## コンテキストと権限

| `enabled` | 直接の読み取り | チャット | MCP |
| --- | --- | --- | --- |
| 省略 | 許可 | 利用可能 | 登録失敗 |
| `True` | 許可 | 利用可能 | 利用可能 |
| `False` | 拒否 | 非表示 | 非表示 |
| 述語関数 | 真なら許可 | 真なら表示 | 真なら表示 |

公開データには `True` を使います。非公開の予約では、ログイン中の利用者から [`context`](../guides/context.md) を作成し、サービスでアクセス権を再確認します。

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## アクション

読み取りはデータを返します。アクションは変更を提案し、承認を待ちます。

| オプション | 役割 |
| --- | --- |
| `preview` | 判断する人に変更内容を表示します。 |
| `preview_in_chat` | モデルからも読み取り専用の見積もりを依頼できるようにします。 |
| `reconcile` | 応答が失われた場合にアクション ID で処理記録を検索します。 |

プレビューのオプションを 1 つ選び、`reconcile` を指定します。[アクションの定義](approval.md#define-an-action)と [Python リファレンス](../reference/python.md#tool)を参照してください。
