---
title: "型付き関数を登録する"
sourceRevision: 94c5e142a2098e237d4f3883ac86a31aada759c453979b365d25ea6d78578058
---

## 空席を検索する

このリクエストでは、利用者がアクセスできる店舗を使用します。モデルは人数を指定します。どのレストランに問い合わせるかはアプリが決めます。

```python
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)
```

`tools=[tables]` を `Agent` に渡すか、[同じ検索を MCP で提供します](mcp.md)。docstring で検索内容を説明し、引数の型で入力、戻り値の型で公開用の結果を定義します。呼び出し元が利用できる関数だけを登録してください。関数名は一意にします。

## 変更をプレビューする

見積もりと承認で同じプレビュー関数を使います。入力はアクションで宣言します。キーワード専用引数 `context` はホストから非公開のサービスを受け取ります。この名前は信頼できるデータ専用です。業務用のキーワード専用引数に `context` という名前を使っている場合は、アップグレード前に変更してください。

```python
from agent_inside import Agent, action

def quote(guests, *, context):
    return context.booking.preview(guests)

@action(preview=quote, preview_enabled=lambda ctx: ctx.can_view)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, actions=[update], contract_version="1", approve=approve,
                 enabled=lambda name, ctx: ctx.can_edit if name == "update" else ctx.can_view)
```

「4 人ならいくら？」という質問には `await agent.run(question, context=ctx)` を呼び出します。利用できる読み取りは `preview_update` で、概要、変更内容、必要に応じて警告を返します。承認を消費することはできません。プレビュー関数には副作用があってはならず、公開フィールドと非公開のリビジョンだけを返す必要があります。プレビュー全体を非公開にするには `preview_enabled` を省略します。

「3 人に変更して」という依頼には `operation=ctx.operation_id` と `journal=ctx.journal` も渡します。この場合に限りバージョン付きアクションを提供できます。ホストは同一トランザクション内で所有者、バージョン、冪等性を再確認します。[承認と復旧](confirmation.md)と [MCP のアクション](mcp.md#offer-a-change)を参照してください。

## 入力を定義する

名前付きパラメーターを使います。SDK は `str`、`bool`、安全な整数、型が 1 種類の `Literal` 値、リスト、再帰を含まない `TypedDict` オブジェクトを受け付けます。`sku: str | None` などの null 許容パラメーターも、指定自体は必須です。省略を認めるには既定値を `None` にします。業務ルールはハンドラー内で検証してください。

## 読み取り結果を検証する

読み取り結果には入力で使える型に加え、有限の `float` 型の測定値や、公開可能な値をまとめた `dict[str, T]` を使えます。例えば `-> list[str]` は `tables` が返す各時刻を検証します。`TypedDict` で公開フィールドを宣言し、関数内でそのフィールドを選択してください。想定外のフィールドがあると、結果がモデルや MCP に届く前に検証に失敗します。チャットでは `ValueError` が送出され、MCP ではツールエラーが返ります。

既存の関数を共有する前に戻り値の型注釈全体を確認してください。一致するレコードが返らない場合でも、MCP クライアントには省略可能なものも含むすべての宣言済みフィールド名と、`Literal` のすべての選択肢が見えます。内部レコードに非公開フィールドが含まれる場合は公開専用の型を使います。

```python
from typing import TypedDict

class PublicStock(TypedDict):
    available: int
    price: float

def stock(sku: str) -> PublicStock:
    """Check availability and price."""
    row = inventory.get(sku)
    return {"available": row.available, "price": row.price}
```

これまで `dict` や `dict[str, Any]` としていた固定形式のレコードには、上の例のように公開フィールドを宣言します。店舗別の件数などのコレクションには、すべてのキーと件数を公開できる場合に限り `dict[str, int]` を使います。未対応の型注釈があると、MCP カタログ全体を読み込めなくなる場合があります。

パラメーターのない関数は空の引数だけを受け付けます。戻り値の型注釈を省略すると、従来どおり JSON の結果を扱います。未対応の型注釈があると、読み取りの登録時に `TypeError` が送出されます。アクションの処理結果には引き続き専用の[承認仕様](confirmation.md)が適用されます。

読み取りが複数あり、少なくとも 1 つの結果に型注釈がある場合、組み込みの Chat Completions レビュー担当は `tables(guests) -> string[]` などのシグネチャを参照できます。対象はそのステップで利用できる読み取りだけです。どちらの SDK でも、概要が UTF-16 で 4,096 コード単位を超えると全体を省略します。

## データベースから読み取る

利用が許可された SQLite 接続と [モデル](providers/README.md) を `ask_stock` に渡します。

```python
from agent_inside import Agent

async def ask_stock(db, model, question):
    def stock(sku: str) -> int:
        """Count bottles on hand for one SKU."""
        row = db.execute(
            "SELECT coalesce(sum(quantity), 0) FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        return row[0]

    result = await Agent(model=model, tools=[stock]).run(question)
    if result.finish_reason != "completed":
        raise RuntimeError(result.finish_reason)
    return result.text
```

ネットワーク I/O には非同期ハンドラーを使用してください。同期ハンドラーはその場で実行されます。JSON 互換の値を返し、変更可能なバッファーは返す前にコピーします。

[SQLite の在庫サンプルを実行](examples.md)して、1 ターン中に 2 回の読み取りが行われることを確認します。

## 公開フィールドを選択する

既存の関数が非公開フィールドを返す場合は、検証、ページ分割、チャットや MCP への公開の前に、結果から公開する部分を抽出します。抽出関数の戻り値の型注釈で公開用の結果を定義します。

```python
from agent_inside import read

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@read(to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

アプリから直接 `inventory` を呼び出した場合は引き続き元の行が返ります。ページ分割を有効にしても、初回の結果が小さければそのまま返ります。大きい場合は同じフィルターと `nextCursor` を使って JSON テキストの断片を集めます。`restarted` が真なら、それまでの断片を破棄してください。1 ページだけでは総数を確定できません。呼び出しごとにアクセス権を再確認し、最新のデータを読み取ります。独自のカーソルを使う場合は `paginate` を省略します。アクションでは `@action(to_model_output=...)` で公開する処理結果の文字列を選択できます。この抽出を行うアクションでは、完了時に `journal.reconcile` からも同じ形式の抽出前の処理結果を `text` に入れて返してください。どちらの経路でも同じ抽出処理を適用します。抽出処理を指定しない場合、照合時には公開可能なテキストを返す必要があります。

## 変更の下書きを作成する

```python
from agent_inside import Agent

def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, proposals=[edit])
```

レビュー済みの提案は `name` と `args` を含む `result.proposal` として返ります。関数はフォームを定義するだけで、実行されることはありません。アプリ内で下書きを表示してください。書き込みには別途、認可と承認が必要です。
