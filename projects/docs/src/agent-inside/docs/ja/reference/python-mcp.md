---
title: "Python MCP サーバー"
sourceRevision: "c55e8b59e26bba70ad0584ee997b7dbfcf5340e7152da81843d49ae7a5cc56c3"
---

## MCP クライアントがアクセスできるもの

SDK はツール一覧を表示するときと実行前に [`enabled`](python-tools.md#check-access-with-enabled-and-context) を確認します。非表示のツールは名前でも呼び出せません。ホストはリクエストごとに[認可](../python/authorization.md)を行います。読み取りではストレージファクトリーを呼び出しません。

照会が配列を返す場合、MCP 2026-07-28 のクライアントは直接受け取ります。

### 即時実行を許可する

[予約を更新するツール](../python/approval.md#ask-for-approval-before-running-a-tool)には承認済みリビジョンが必要です。承認を無効にできるのは、リビジョンなしで書き込めるハンドラーだけです。ホストは SDK 管理下の `action_id` で処理記録を検索できます。MCP クライアントにはこの ID は渡りません。公開する変更をすべて即時実行できるサーバーでは、登録時に `preview=False` を設定して `approve` を省略します。書き込みを追跡するため、範囲を限定したストレージファクトリーは残します。クライアントはツールの引数でこのオプションを設定できません。

## create_mcp_server

| パラメーター | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `name` | string | はい | — | サーバー名。 |
| `version` | string | はい | — | サーバーバージョン。 |
| `title` | string | いいえ | — | サーバーの表示名。 |
| `description` | string | いいえ | — | サーバーの提供内容を説明します。 |
| `icons` | `mcp.types.Icon` のリスト | いいえ | — | 各アイコンに `src` が必須で、`mimeType`、`sizes`、`theme` も指定できます。 |
| `website_url` | string | いいえ | — | サーバーの Web サイト。`websiteUrl` として公開されます。 |
| `tools` | ツールのシーケンス | はい | — | すべてのツールに `enabled` を設定します。 |
| `instructions` | string | いいえ | — | サーバーの使い方をクライアントに伝えます。 |
| `tool_options` | ツール名をキーとするマップ | いいえ | — | クライアントでのツールの表示や入力の求め方を調整します。 |
| `configure` | 関数 | いいえ | — | 公式の `MCPServer` にリソース、プロンプト、補完を登録します。 |
| `extensions` | リスト | いいえ | — | 公式 SDK の拡張機能をインストールします。 |
| `subscriptions` | イベントバス | いいえ | — | 共有バスで購読中のクライアントに変更を配信します。 |
| `cache_hints` | メソッドをキーとするマップ | いいえ | — | キャッシュ可能な結果の鮮度と共有に関するヒントを設定します。 |
| `request_state_key` | `bytes` または `str` | いいえ | サーバーインスタンスごとにランダム | 同じ入力リクエストを処理するレプリカ間でシークレットを共有します。 |
| `streaming` | Boolean | いいえ | `False` | `True` にすると MCP 2026-07-28 で SSE による途中通知を許可します。単純な呼び出しは JSON を返す場合があります。時間がかかる場合、Python SDK は通知がなくても接続維持用の ping を送るため SSE に切り替えることがあります。既定では最終結果のみを送ります。購読ストリームは常に SSE を使います。 |
| `logger` | [ロガー](logging.md) | いいえ | なし | 呼び出しとターンを記録します。 |
| `storage` | 関数 | アクション | なし | 現在のコンテキストを[スレッドのストレージ](../python/storage.md)に対応付けます。 |
| `preview` | Boolean | いいえ | `True` | 承認に関するホストのポリシー。 |
| `approve` | 関数 | プレビュー付きのアクション | なし | `offer` と `context` をキーワード引数で受け取ります。真偽値を直接または非同期で返します。即時書き込みでは省略します。 |
| `allowed_hosts` | 文字列のリスト | OAuth を使わない場合 | OAuth リソースのホストとポート | 信頼できる Host ヘッダーを許可します。 |
| `context` | 関数 | 非公開のツール | なし | リクエストから呼び出し元のコンテキストを取得します。非同期でも構いません。 |
| `auth` | AuthSettings | トークン検証器を使う場合 | なし | [OAuth 設定](../python/authorization.md#protect-the-mcp-server-with-oauth)。 |
| `token_verifier` | TokenVerifier | 認証を使う場合 | なし | アクセストークンを検証します。 |

`name` から `website_url` までのフィールドでサーバーを識別します。MCP 2026-07-28 のクライアントは `_meta["io.modelcontextprotocol/serverInfo"]` で受け取ります。従来の初期化手順を使うクライアントは `serverInfo` を `initialize` の結果で受け取ります。

プロトコルのバージョンを固定して[検出処理を省く](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle)クライアントは、キャッシュされたサーバー機能と指示を使うか、`server/discover` で取得します。応答メタデータのサーバー識別情報には含まれません。

ファクトリーは ASGI アプリを返します。稼働中のホストを再利用するには、[そのサーバーにツールを登録します](../examples/python-mcp.md#add-tools-to-an-existing-server)。

## MCP 向けにツールを調整する

`tool_options` を `tools` と一緒に渡します。登録名をキーにします。

```python
tool_options = {
    "tables": {
        "title": "Available tables",
        "annotations": {"openWorldHint": False},
    }
}
```

- `title`、`icons`、`annotations`、`_meta` は `tools/list` でツールを説明します。Agent Inside はツールから `readOnlyHint` を導き、矛盾する値を拒否します。アノテーションでアクセス権は付与されません。
- `request_input` は実行前に公式サーバーのリクエストコンテキストを受け取ります。ルート、サンプリング、入力要求を求めるには `InputRequiredResult` を返します。続行するには `None` を返します。応答と送り返された状態は信頼しないでください。承認待ちの変更を承認できるのはホストの `approve` コールバックだけです。
- `content` は検証済み結果のコピーを受け取ります。テキスト、画像、音声、リソースリンク、埋め込みリソースなどの MCP コンテンツブロックを返します。元の結果は `structuredContent` でも取得できます。レンダリングで例外が発生すると、クライアントに既定の JSON テキストと操作結果が返ります。

## リクエストの状態を保護する

[複数回のやり取りを伴うリクエスト](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)が `requestState` を返すと `create_mcp_server()` が自動で保護します。Python SDK は状態を暗号化して認証します。検証済みの値を `ctx.params.get("requestState")` で読み取ります。呼び出し元の権限は毎回確認してください。

状態の有効期間は 10 分です。値、対象、引数が変わるとツールの実行前に `-32602` が返ります。再起動後や別レプリカでも続けるには同じサーバー名と同じシークレットを `request_state_key` に指定します（ランダムな 32 バイト以上）。両 SDK の通信形式は異なるため、すべて同じ言語に振り分けます。

`register_tools()` に渡す既存サーバーの場合、ホストに公式の `RequestStateBoundary` ミドルウェアを導入します。

## サーバー機能を追加する

SDK は ASGI アプリの構築時に `configure` を 1 回呼び出します。公式の `MCPServer` デコレーターでリソース、URI テンプレート、プロンプト、補完を登録します。たとえば `configure=configure` を `create_mcp_server()` に渡して日替わりメニューとプロンプトを公開します。

```python
from mcp.server import MCPServer


def configure(server: MCPServer) -> None:
    @server.resource("menu://{day}")
    def daily(day: str) -> str:
        return f"Menu for {day}"

    @server.prompt(name="menu")
    def menu() -> str:
        return "What is on the menu today?"
```

拡張機能はネイティブツール、リソース、ミドルウェア、独自メソッドを追加できます。ネイティブツール名はどの Agent Inside ツールとも重複できません。ネイティブツール、リソース、プロンプトのアクセス制御はホストが行います。`enabled` と承認フローを再利用するには `tools` で関数を登録します。

変更通知には `InMemorySubscriptionBus` のインスタンスを `subscriptions` に渡し、そのインスタンスでイベントを発行します。バスの範囲は同じイベントを見られる呼び出し元に限定します。`cache_hints` を設定する際は呼び出し元固有の結果を非公開にします。

HTTP アダプターが応答するのはクライアントが要求した対応済み通知種別だけです。従来の接続では購読機能を通知せず、キャッシュのヒントも受け取りません。

`request_input` が入力要求を返すと `create_mcp_server()` と `register_tools()` はどちらもツールを実行せずに旧クライアントに `isError: true` を返します。必要な機能のない MCP 2026-07-28 クライアントには JSON-RPC エラー `-32021` が返ります。

メニューリソース、プロンプト、引数の補完、購読の例は[プロトコルテスト](../../test/protocol.py)を参照してください。

## register_tools

既存の `Server` を第 1 引数に渡します。キーワード引数 `tools`、`tool_options`、`context`、`storage`、`approve`、`preview`、`logger` の役割は上記と同じです。関数はハンドラーを設定したサーバーを返します。トランスポートと認証はホストが管理します。

- [Python リファレンス](python.md#create_mcp_server)
- [登録のテスト](../../test/mcp_read.py)
