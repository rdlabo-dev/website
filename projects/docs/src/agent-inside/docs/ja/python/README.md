---
title: "ツール · Python"
sourceRevision: 955b50c93ea26b0a6d84d8bd38fbeeab3176def1da75c8c1a19676cff9efab6d
---

読み取りツールは直接呼び出せる関数です。別の呼び出し元から使えるようにするには、同じ関数を[エージェント](agent.md)や [MCP サーバー](mcp.md)に渡します。

```sh
python -m pip install agent-inside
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

SDK は Pydantic の `Annotated` の制約、バリデーター、シリアライザーを維持します。Python から直接呼び出す場合は引数名を使い、検証済みの Python の値が返ります。エージェントと MCP はスキーマの入力エイリアスを使い、シリアライズ済みの結果を受け取ります。アップグレード時は既存の型注釈、特に以前は無視されていたバリデーターやエイリアスを確認します。バリデーターとデフォルトファクトリーには副作用のないものを使います。承認処理の再開時に再検証されることがあります。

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

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview=False` を設定します。

| オプション | 役割 |
| --- | --- |
| `id` | アクションごとに `booking.update` などの固定 ID を付けます。読み取りでは省略できます。 |
| `preview` | 判断する本人に変更内容を表示します。 |

見積もりには料金を返す読み取りを登録します。エージェントや MCP サーバーは、読み取りの ID も含めて ID の重複を拒否します。[アクションの定義](approval.md#define-an-action)と [Python リファレンス](../reference/python.md#tool)を参照してください。

アクションは必ず await します。直接読み取る場合は元の関数と同じ同期または非同期の呼び出し規約に従います。

即時実行を許可するには、キーワード専用引数 `revision` と `action_id` に既定値を設定し、省略された場合にも対応します。

## 承認を求める

[モデルを使わずにフォームを送信](approval.md#request-approval-from-a-form)するか、[チャットを使います](approval.md#request-approval-from-chat)。どちらも同じ[確認と復旧の手順](approval.md#confirm-or-decline)を使います。

プレビューでは、空白以外の文字を含む `summary` と非公開の `revision`、空でない `changes` オブジェクトを返します。任意の `warnings` は文字列の配列です。シリアライズ後のプレビューは 16 KiB 以内に収めます。

引数は JSON で送ります。バリデーターは Pydantic モデル、日付、日時、有限の十進数を返せます。同じ入力から常に同じ結果を返すようにしてください。承認時に保存済みの引数から値を再構築し、提案を再確認します。

直接の読み取りとアクションを追跡するには、`agent_inside.tools` ロガーで DEBUG を有効にします。非同期ハンドラーは Python のタスクキャンセルを使います。

### バージョンの競合

リビジョンが変わり、何も書き込まなかった場合は `{"status":"version_conflict"}` を返します。呼び出し元には `{"status":"not_executed"}` が返ります。新しいプレビューを取得し、改めて確認を求めます。

即時実行では承認済みのリビジョンやアクション ID は渡されません。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。
