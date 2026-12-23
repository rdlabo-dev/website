---
title: "ツール · Python"
sourceRevision: a034f02fec19861fbab823b4e8e065b86f87c0b7ebcdb26ce252322d2a7e11da
---

## @tool()

関数名がチャットと MCP でのツール名になります。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `id` | string | アクション | なし | レジストリ内で一意の固定識別子。 |
| `enabled` | 真偽値または述語関数 | MCP | [呼び出し元による](#context-and-permissions) | 現在の呼び出し元のコンテキストを確認します。 |
| `preview` | 関数 | アクション | 読み取り専用 | 書き込みを行わずに[提案](approval.md#define-an-action)を作成します。 |
| `Docstring` | str | チャットと MCP | なし | ツールを呼び出すタイミングを説明します。 |
| `Parameter annotations` | Python の型 | 入力 | — | 引数を検証します。省略可能な値には引数の既定値を使います。 |
| `Return annotation` | Python の型 | はい | — | 公開結果を検証します。 |

最初の 3 項目はデコレーターに渡します。入力モデルは `inputs` で確認します。プレビューには名前付きの入力と `context` が渡されます。操作を実行するのは関数本体です。自動的に渡される `context`、`revision`、`action_id` を使う場合は、キーワード専用引数として宣言します。

## スキーマ

レコードでは [TypedDict](../../test/tools.py) を使うと、非公開のメモを除外しながら空き時間と料金を公開できます。

SDK は Pydantic の `Annotated` の制約、バリデーター、シリアライザーを維持します。Python から直接呼び出す場合は引数名を使い、検証済みの Python の値が返ります。エージェントと MCP はスキーマの入力エイリアスを使い、シリアライズ済みの結果を受け取ります。アップグレード時は既存の型注釈、特に以前は無視されていたバリデーターやエイリアスを確認します。バリデーターとデフォルトファクトリーには副作用のないものを使います。承認処理の再開時に再検証されることがあります。

入力のエイリアスには、それぞれ空白以外の文字を含む一意の文字列を使います。たとえば `quantity: Annotated[int, Field(validation_alias="units")]` は、Python では `quantity=2`、MCP では `{"units": 2}` を受け付けます。承認処理では元の JSON を保存し、提案の復元時に再検証します。エイリアスのパスや複数候補には対応していません。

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

## 直接呼び出し

読み取りでは `context` が宣言されていれば渡せます。残りの設定はアクションに適用されます。

関数の引数を渡し、以下の設定にはキーワード引数を使います。判断を送るときは元の引数を省略します。復旧時はアクションの `restore` メソッドにスレッド ID を渡します。承認を求める呼び出しは [Result](agent.md#result) を返します。復元時には `None` が返ることもあります。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `context` | アプリが定義 | 必要な場合 | なし | 現在の権限とサービス。 |
| `storage` | [スレッドのストレージ](approval.md#thread-storage) | 提案、判断、復元 | なし | 呼び出し元とリソースに範囲を限定します。 |
| `version` | string | いいえ | ツールの `id` | 保存されたアクションの契約バージョン。 |
| `preview` | Boolean | いいえ | `True` | 新しい提案に承認を求めます。 |
| `approval_timeout_ms` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値。 |
| `action_id` | string | 判断時 | — | 承認待ちの提案を識別します。 |
| `action` | string | 判断時 | — | `approve` または `reject`。 |
| `thread_id` | string | 復元 | — | 開き直すスレッド。 |

## アクション

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview=False` を設定します。

見積もりには料金を返す読み取りを登録します。エージェントや MCP サーバーは、読み取りの ID も含めて ID の重複を拒否します。[アクションの定義](approval.md#define-an-action)と [Python リファレンス](../reference/python.md#tool)を参照してください。

アクションは必ず await します。直接読み取る場合は元の関数と同じ同期または非同期の呼び出し規約に従います。

即時実行を許可するには、キーワード専用引数 `revision` と `action_id` に既定値を設定し、省略された場合にも対応します。

## 承認を求める

[モデルを使わずにフォームを送信](approval.md#request-approval-from-a-form)するか、[チャットを使います](approval.md#request-approval-from-chat)。どちらも同じ[確認と復旧の手順](approval.md#confirm-or-decline)を使います。

引数は JSON で送ります。バリデーターは Pydantic モデル、日付、日時、有限の十進数を返せます。同じ入力から常に同じ結果を返すようにしてください。承認時に保存済みの引数から値を再構築し、提案を再確認します。

直接の読み取りとアクションを追跡するには、`agent_inside.tools` ロガーで DEBUG を有効にします。非同期ハンドラーは Python のタスクキャンセルを使います。

### バージョンの競合

リビジョンが変わり、何も書き込まなかった場合は `{"status":"version_conflict"}` を返します。呼び出し元には `{"status":"not_executed"}` が返ります。新しいプレビューを取得し、改めて確認を求めます。

即時実行では検証済みの出力または `{"status":"not_executed"}` が返ります。バージョンとタイムアウトは省略してください。承認済みのリビジョンやアクション ID は渡されません。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。
