---
title: "TypeScript MCP サーバー"
sourceRevision: "c1c1928c0541787f396f9cbfe5f553d55414d099678def2d694a42b836c5da94"
---

## MCP クライアントがアクセスできるもの

SDK はツール一覧を表示するときと実行前に [`enabled`](typescript-tools.md#access-control-and-visibility) を確認します。非表示のツールは名前でも呼び出せません。ホストはリクエストごとに[認可](../typescript/authorization.md)を行います。読み取りではストレージファクトリーを呼び出しません。

照会が配列を返す場合、MCP 2026-07-28 のクライアントは直接受け取ります。

### 即時実行を許可する

[予約を更新するツール](../typescript/approval.md#ask-for-approval-before-running-a-tool)には承認済みリビジョンが必要です。承認を無効にできるのは、リビジョンなしで書き込めるハンドラーだけです。ホストは SDK 管理下の `actionId` で処理記録を検索できます。MCP クライアントにはこの ID は渡りません。公開する変更をすべて即時実行できるサーバーでは、登録時に `preview: false` を設定して `approve` を省略します。書き込みを追跡するため、範囲を限定したストレージファクトリーは残します。クライアントはツールの引数でこのオプションを設定できません。

## createMcpServer

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `name` | string | はい | — | サーバー名。 |
| `version` | string | はい | — | サーバーバージョン。 |
| `title` | string | いいえ | — | サーバーの表示名。 |
| `description` | string | いいえ | — | サーバーの提供内容を説明します。 |
| `icons` | `Icon` のリスト | いいえ | — | 各アイコンに `src` が必須で、`mimeType`、`sizes`、`theme` も指定できます。 |
| `websiteUrl` | string | いいえ | — | サーバーの Web サイト。`websiteUrl` として公開されます。 |
| `tools` | ツール名をキーとするマップ | はい | — | すべてのツールに `enabled` を設定します。 |
| `instructions` | string | いいえ | — | サーバーの使い方をクライアントに伝えます。 |
| `toolOptions` | ツール名をキーとするマップ | いいえ | — | クライアントでのツールの表示や入力の求め方を調整します。 |
| `configure` | 関数 | いいえ | — | 公式の `McpServer` にリソース、プロンプト、補完を登録します。 |
| `extensions` | リスト | いいえ | — | 公式 SDK の拡張機能をインストールします。 |
| `subscriptions` | イベントバス | いいえ | — | 共有バスで購読中のクライアントに変更を配信します。 |
| `cacheHints` | メソッドをキーとするマップ | いいえ | — | キャッシュ可能な結果の鮮度と共有に関するヒントを設定します。 |
| `requestStateKey` | `Uint8Array` または文字列 | いいえ | サーバーインスタンスごとにランダム | 同じ入力リクエストを処理するレプリカ間でシークレットを共有します。 |
| `streaming` | Boolean | いいえ | `false` | `true` にすると MCP 2026-07-28 で SSE による途中通知を許可します。単純な呼び出しは JSON を返す場合があります。既定では最終結果のみを送ります。購読ストリームは常に SSE を使います。 |
| `logger` | [ロガー](logging.md) | いいえ | なし | 呼び出しとターンを記録します。 |
| `storage` | 関数 | ツールが `preview` を定義している場合 | なし | 現在のコンテキストから[スレッドのストレージ](../typescript/storage.md)を取得します。 |
| `preview` | Boolean | いいえ | `true` | 承認に関するホストのポリシー。 |
| `approve` | 関数 | プレビューを伴うアクション | なし | `threadId` と `context` を含む承認待ちの提案を受け取り、真偽値を同期または非同期で返します。即時書き込みでは省略します。 |

`name` から `websiteUrl` までのフィールドでサーバーを識別します。MCP 2026-07-28 のクライアントは `_meta["io.modelcontextprotocol/serverInfo"]` で受け取ります。従来の初期化手順を使うクライアントは `serverInfo` を `initialize` の結果で受け取ります。

プロトコルのバージョンを固定して[検出処理を省く](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle)クライアントは、キャッシュされたサーバー機能と指示を使うか、`server/discover` で取得します。応答メタデータのサーバー識別情報には含まれません。

## MCP 向けにツールを調整する

`toolOptions` を `tools` と一緒に渡します。登録名をキーにします。

```ts
const toolOptions = {
  tables: {
    title: 'Available tables',
    annotations: { openWorldHint: false },
  },
}
```

- `title`、`icons`、`annotations`、`_meta` は `tools/list` でツールを説明します。Agent Inside はツールから `readOnlyHint` を導き、矛盾する値を拒否します。アノテーションでアクセス権は付与されません。
- `requestInput` は実行前に公式 SDK の `mcpReq` を受け取ります。ルート、サンプリング、入力要求には `InputRequiredResult` を返し、続行するには `undefined` を返します。応答と送り返された状態は信頼しません。承認できるのはホストの `approve` コールバックだけです。
- `content` は検証済み結果のコピーを受け取ります。テキスト、画像、音声、リソースリンク、埋め込みリソースなどの MCP コンテンツブロックを返します。元の結果は `structuredContent` でも取得できます。レンダリングで例外が発生すると、クライアントに既定の JSON テキストと操作結果が返ります。

## リクエストの状態を保護する

[複数回のやり取りを伴うリクエスト](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)が `handle()` 経由でハンドラーに届く場合、Agent Inside は送信する `requestState` に自動で署名し、返送時に検証します。`requestInput` では検証済みの値を `req.requestState()` で読みます。署名付き状態はクライアントから読めるため秘密情報を含めず、毎回、本人情報とアクセス権を再確認します。

状態の有効期間は 10 分です。値、対象、引数が変わるとツールの実行前に `-32602` が返ります。再起動後や別レプリカでも続けるには同じサーバー名と同じシークレットを `requestStateKey` に指定します（ランダムな 32 バイト以上）。両 SDK の通信形式は異なるため、すべて同じ言語に振り分けます。

次の 2 経路ではこの自動保護が適用されません。

- `register()` はホストの `McpServer` にツールを追加しますが、リクエスト状態の保護は設定しません。ホストが `requestState.verify` を設定し、対応するコーデックで送信時に署名します。`requestStateKey` を `createMcpServer()` に設定してもホストのサーバーには影響しません。
- `ctx.use()` で登録した拡張ミドルウェアは検証前に動きます。`next()` を呼ばずに応答するなら、使う `requestState` を拡張機能で検証し、返す状態に署名する必要があります。

## サーバー機能を追加する

SDK は `configure` を、`handle()` で新しいサーバーを作成するたびに、また `register()` を呼ぶときに実行します。呼び出し元にアクセス権がある機能だけを登録します。Agent Inside ツールの `enabled` によるチェックは、独自に登録したリソースやプロンプトには適用されません。

`configure` では公式の上位 API である `McpServer` の登録メソッドを使います。拡張機能では `ctx.mcp.registerTool()` からネイティブツールも登録できます。その場合は独自にアクセス権を確認してください。

変更通知には `InMemoryServerEventBus` のインスタンスを `subscriptions` に渡し、そのインスタンスでイベントを発行します。バスの範囲は同じイベントを見られる呼び出し元に限定します。`cacheHints` を設定する際は呼び出し元固有の結果を非公開にします。

HTTP アダプターが応答するのはクライアントが要求した対応済み通知種別だけです。従来の接続では購読機能を通知せず、キャッシュのヒントも受け取りません。

メニューリソース、プロンプト、引数の補完、購読の例は[プロトコルテスト](../../test/protocol.mjs)を参照してください。

## リクエストの処理とツールの登録

権限を確認するツールでは両メソッドの第 2 引数に `context` を含めます。`handle()` ではリクエストごとにユーザーを認証します。`register()` は登録時に公開するツールを決めるため、ユーザーや権限の範囲が変わったら再登録します。

| メソッド | 必須引数 | 戻り値 |
| --- | --- | --- |
| `handle(request, { context })` | Fetch の `request` | `Promise<Response>` |
| `register(server, { context })` | 既存の MCP `server` | 登録済みの `McpServer` |

追加入力には `handle()`、`register()` ともに MCP 2026-07-28 以降が必要です。`requestInput` で旧クライアントに入力を求めた場合、クライアントへの問い合わせやツールの実行を行わず、ツールが `isError: true` を返します。新しいクライアントに要求した機能がない場合は JSON-RPC エラー `-32021` が返ります。

- [TypeScript リファレンス](@agent-inside.mcp.md#createmcpserver)
- [登録のテスト](../../test/mcp-read.mjs)
