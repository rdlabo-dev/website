---
title: "チャットと MCP でツールを共有する"
sourceRevision: 6b1281777f63ad3a74e05c5c9d075289329778f71d5bb1a73c516dd6faa109ba
---

アプリ内チャットと同じ Python 関数を使って、外部アシスタントからも空席を検索できます。モデルはアシスタント側が用意します。サーバーでは[公式 Python SDK](https://github.com/modelcontextprotocol/python-sdk) を使ってステートレスな Streamable HTTP を提供します。更新には[バージョン付きアクションを提供](#offer-a-change)します。[承認とコミット](confirmation.md)はアプリが制御します。

## オフラインで試す

Linux（x86_64、arm64）、macOS arm64、Windows x86_64 のいずれかで CPython 3.12 以降を使います。リポジトリのルートで次のコマンドを実行してください。

```sh
# Rust をインストールし、リポジトリのルートで実行
python -m pip install './sdk/python[mcp]'
python -I examples/python/shared.py
```

[実行例](../../examples/python/shared.py)では公式の MCP クライアントをメモリ内で実行します。チャットと MCP はどちらも `7 pm or 8 pm` を出力します。ソケットも API キーも不要です。実際の Chat Completions モデルを使う場合は `[chat,mcp]` をインストールします。

## 権限ルールを共有する

店舗を認証済みの呼び出し元に紐付けます。認証レイヤーから取得した現在の所属情報と認証情報のスコープを使います。どちらの値も、モデルの引数や MCP リクエストのメタデータからは取得しません。

```python
from agent_inside import Agent, authorized_tools
from agent_inside.mcp import create_mcp_server

def tools_for(principal):
    def tables(guests: int) -> list[str]:
        """Find tables tonight"""
        if guests < 1:
            raise ValueError("Expected at least one guest")
        return principal.venue.find_tables(guests)

    return authorized_tools({tables: ["tables.read"]},
                            current=principal.permissions, scopes=principal.scopes)

def chat(model, principal):
    return Agent(model, tools=tools_for(principal))

app = create_mcp_server(
    "restaurant", allowed_hosts=["booking.example.com"],
    tools=lambda request: tools_for(request.state.user),
)
```

返された ASGI アプリで lifespan を有効にして実行します。`/mcp` を認証ミドルウェアで保護します。リクエストごとに認証情報を検証し、現在のユーザー、テナント、権限、スコープを `request.state.user` に読み込みます。未認証のリクエストは処理開始前に拒否してください。マウントしたアプリでは親の lifespan 内で `app.router.lifespan_context(app)` を実行します。

## 呼び出し元が参照できる範囲を確認する

- `tools(request)` は同期でも非同期でも構いません。許可された、副作用のない関数だけを返してください。空のリストを返すとすべての読み取りが非表示になります。一覧取得時も呼び出し時もカタログを再解決します。名前を直接指定した場合も同様です。
- `authorized_tools` は両方の許可リストにすべての必要な権限が含まれることを求めます。ホスト側ですでに関数を絞り込んでいる場合は、そのリストをそのまま返してください。オブジェクト単位の確認はサービス側で行います。書き込みハンドラーを読み取りとして登録してはいけません。
- クライアントには docstring、引数のスキーマ、宣言した出力スキーマ、[公開用の結果](tools.md#select-public-fields)が公開されます。検索処理で公開フィールドを選択してください。アダプターは実行前に不正な入力を拒否し、ハンドラーの例外の詳細は公開しません。
- 応答には JSON テキストと構造化された内容が含まれます。古いプロトコルではレコードを最上位に置き、オブジェクト以外の値を `result` に格納します。`PublicStock | None` の場合、該当するレコードがなければ `{"result": null}` になります。MCP を有効にする前に[公開されるフィールド](tools.md#validate-a-read-result)を確認してください。結果の上限は 1 MiB です。
- `allowed_hosts` には HTTP のホスト名を指定し、標準以外のポートを使う場合はポート番号も含めます。必要に応じて、信頼するブラウザーのオリジンを `allowed_origins` に記載します。既定の上限は、サーバーインスタンスごとに毎秒 100 回のツール呼び出しです。`max_calls_per_second` をローカルで設定し、複数インスタンスをまたぐ制限はゲートウェイで適用してください。

## 変更操作を提供する

チャットと同じ[エージェントとプレビュー](tools.md#preview-a-change)を使います。このサーバーでは、ミドルウェアがリクエストを認証し、信頼できる操作 ID、ジャーナル、リクエスト単位のサービスを提供することを前提としています。

```python
from agent_inside.mcp import create_mcp_server

def booking_server(agent):
    def operation(request, name, args):
        ctx = request.state.booking
        return ctx.operation_id, ctx.journal

    return create_mcp_server(
        "booking", tools=agent, allowed_hosts=["booking.example.com"],
        context=lambda request: request.state.booking, operation=operation,
    )
```

`operation` リゾルバーを指定しない場合、アダプターは書き込みを非表示にします。対象になるのはバージョン付きアクションだけです。直接呼び出した場合はモデルの推論を行いません。リゾルバーは固定の業務 ID と永続ジャーナルを、認証済みのテナント、ユーザー、意図した操作に紐付ける必要があります。再試行時にも同じものを使い、モデルが指定した引数から識別情報を導出しないでください。未完了の操作には元の通信経路を使い続けます。同じ ID で別の呼び出しを行うと競合します。

`confirmation_required` が返ったら、アプリ内で非公開の保留記録を確認します。フォームによる入力要求に対応するクライアントは再確認を依頼できますが、その応答で承認を与えることはできません。その他のクライアントは同じ引数で再度呼び出せます。アプリは[操作に完全に一致する承認](confirmation.md#resume-the-operation)を検証し、実行権をアトミックに取得する必要があります。MCP 経由で伝わるのはステータスだけです。応答が失われるとサーバーは処理結果の照合を試み、後続の呼び出しで照合を再開できます。`outcome_unknown` の場合は元の ID を保持し、業務上の記録を確認してください。二度目の書き込みを始めてはいけません。`thread_conflict` が返ったら処理を止め、操作の紐付けを確認します。`not_executed` が確定した場合は新しい操作が必要です。

## リソースとプロンプト

サーバー情報として `title`、`description`、`website_url`、`icons`、`instructions` を `create_mcp_server` に渡します。ツールには `tool_metadata={"tables": {"title": "Table availability"}}` を使います。公開されるツールに付加できるのは `title`、`icons`、`_meta` だけです。

`on_list_resources`、`on_list_resource_templates`、`on_read_resource`、`on_list_prompts`、`on_get_prompt`、`on_completion` には、インストール済みの MCP SDK の非同期コールバックを再利用します。各コールバックは SDK のリクエストコンテキストとパラメーターを受け取ります。直接の読み取りやプロンプトの要求も含め、各コールバックで認証済みの主体を確認してください。ツールの利用許可だけでは、リソースやプロンプトへのアクセスは許可されません。[オフラインのサーバーとクライアント](../../examples/python/shared.py)を参照してください。
