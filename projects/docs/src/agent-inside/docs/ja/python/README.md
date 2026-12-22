---
title: "ツール · Python"
sourceRevision: 1d88648045fa1ec446d5bc159e0b027691b6df47dc27105f440fe6a8b805a0cd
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

エージェントと MCP では変更に承認が必要です。アクションを関数として呼び出すと、既定では直ちに実行されます。

| オプション | 役割 |
| --- | --- |
| `id` | 各アクションに `booking.update` などの固定 ID を付けます。読み取りでは省略できます。 |
| `preview` | 判断する人に変更内容を表示します。 |
| `preview_in_chat` | モデルからも読み取り専用の見積もりを依頼できるようにします。 |
| `reconcile` | 応答が失われた場合にアクション ID で処理記録を検索します。 |

プレビューのオプションを 1 つ選びます。エージェントと MCP には `reconcile` を指定します。各エージェントと MCP サーバーは、読み取りの ID も含めて重複した ID を拒否します。[アクションの定義](approval.md#define-an-action)と [Python リファレンス](../reference/python.md#tool)を参照してください。

## 1 つのエンドポイントでプレビューと保存を行う

独自の承認フローを持つフォームでは、サーバー側のコードでプレビューモードを設定します。認証済みの予約をコンテキストとして渡します。クライアントから受け付けるのは入力と任意のハッシュだけです。

```python
def quote(guests, *, context):
    return context.quote(guests)


@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: int, *, context) -> int:
    return context.save(guests)


async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

1. ハッシュを省略すると `{preview, hash}` が返ります。概要、変更内容、警告があればその内容を表示します。リビジョンは非公開のままです。
2. 確認後、同じ入力とハッシュを送信します。ハッシュが一致すれば、再度プレビューを生成せずに呼び出しごとに 1 回実行し、検証済みの出力を返します。一致しない場合は新しいプレビューが返ります。プレビューの応答と実行結果の形式は区別できるようにしてください。
3. 書き込む前にサービス側でアクセス権、対象、現在の条件を再確認します。ハッシュの対象はツール ID と検証済みの JSON 入力です。誰でも計算できるため、同意や情報の新しさの証明にはならず、リプレイも防げません。

変更ハンドラーが `{"status":"version_conflict"}` を返すと、直接呼び出しは `{"status":"not_executed"}` だけを返します。レコードを再取得し、改めて判断を求めます。成功時のスキーマは完了した書き込みにだけ適用されます。

プレビューモードでは、ハッシュの計算、プレビュー、実行に同じ正規化済み JSON 入力を使います。キーには文字列を使い、順序が重要な場合は明示的に配列を使います。両方のリクエストで同じ SDK を使ってください。

直接呼び出しでは `enabled` を確認し、入力と実行結果を検証します。SDK が管理するリビジョンやアクション ID は渡されません。承認と重複送信への対応はアプリが担います。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。

アクションでは `preview` と `hash` を呼び出し元のために予約します。両方の呼び出し方法に対応するには、キーワード専用引数の `revision` と `action_id` に既定値を設定し、渡されなかった場合を明示的に処理します。
