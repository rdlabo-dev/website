---
title: "ツール · Python"
sourceRevision: 6d55ad99378e014b5e9c90a594c7dad1ca84608f84106eb51c8410dc611bc975
---

読み取りツールは直接呼び出すほか、[エージェント](agent.md)に呼び出させたり、[MCP](mcp.md) で公開したりできます。wheel は Linux（glibc 2.17 以上、x86-64 または arm64）、macOS arm64、Windows x86-64 の標準 CPython 3.12 以上に対応します。

```sh
python -m pip install agent-inside==0.3.0
```

## 読み取り

このコードを `lookup.py` として保存し、`python lookup.py` を実行します。モデルも認証情報も不要です。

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

## コンテキストと権限

MCP では `enabled` を明示的に指定します。`enabled=True` は公開データに限って使います。非公開の `booking` ツールでは `enabled=lambda ctx: ctx.allowed` を指定し、ログイン中の呼び出し元のコンテキストを別に渡します。

```python
booking(context=context)
```

認証済みリクエストからコンテキストを作成します。その中のサービスクライアントが実行できる操作を許可されたものに限定し、実行時にもアクセス権を確認します。[非公開の予約の例](../../test/tools.py)を参照してください。

## スキーマ

パラメーターの型注釈で入力を定義します。キーワード専用引数の `context` はモデルが渡す引数に含まれません。戻り値の型注釈で公開する結果を定義します。[TypedDict](../../test/tools.py) を使って選んだフィールドだけを公開し、非公開のメモは除外します。

## アクション

変更には人による承認が必要です。確認だけに使う場合は `preview`、読み取り専用の見積もりをチャットで共有する場合は `preview_in_chat` を使います。コミット時に承認済みのリビジョンを確認します。結果が不明な書き込みをアクション ID で照合できるよう `reconcile` を用意します。

[承認と復旧](drafts.md) · [Python リファレンス](../api/python.md#tool)
