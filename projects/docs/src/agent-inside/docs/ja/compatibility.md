---
title: "1.x の互換性"
sourceRevision: "6bd89600ff129be322486578a765fb8f3f640e5ca04efa9d9caa729eb896fe39"
---

1.0 以降、パッチリリースでは不具合を修正し、マイナーリリースでは後方互換性のある機能を追加することがあります。文書化された API を使っている既存のコードは、アップグレード後も引き続き動作することを想定しています。エクスポートの削除、必須引数の追加、承認の既定動作の変更、取り得る値が決まっている結果やイベントのユニオン型へのケースの追加には、メジャーリリースと移行ガイドが必要です。不具合の修正により、従来から文書に記載された検証規則や認可規則に違反していたリクエストが拒否されることがあります。

## 公開されているインポート元

公開シグネチャと型は [TypeScript リファレンス](reference/typescript.md)と [Python リファレンス](reference/python.md)に掲載しています。

| TypeScript のインポート元 | 実行時のエクスポート |
| --- | --- |
| `@agent-inside/core` | `createAgent`、`tool`、`memoryStorage`、`durableStorage`、`webStorage`、`AgentError`、`VersionConflictError` |
| `@agent-inside/core/cloudflare` | `workersProvider`、`workersJev` |
| `@agent-inside/core/openrouter` | `openRouterJev` |
| `@agent-inside/core/redis` | `redisStorage` |
| `@agent-inside/core/vercel` | `vercelDecisions` |
| `@agent-inside/mcp` | `createMcpServer` |
| `@agent-inside/auth` | `protectMcp` |

| Python の `agent-inside` のインポート元 | 公開名 |
| --- | --- |
| `agent_inside` | `Agent` や `tool` を含む `agent_inside.__all__` の各名前 |
| `agent_inside.providers` | `chat`、`decision`、`create_openai`、`create_google` |
| `agent_inside.redis` | `redis_storage` |
| `agent_inside.mcp` | `create_mcp_server`、`register_tools` |

内部モジュール、生成ファイルのパス、ネイティブバインディングはリリース間で変わることがあります。プロバイダーや MCP SDK の更新前に[依存パッケージの互換性](dependencies.md)を確認してください。

## 呼び出し側ですべてのケースを網羅できる項目

両 SDK とも、`Result.status`、`StreamEvent.type`、`ProgressStage`、`AgentError.reason`、`AgentError.limitReason`（Python では `limit_reason`）が取り得る値は決まっています。ケースの追加、削除、改名にはメジャーリリースが必要です。マイナーリリースでは `Usage` や HTTP 応答に任意のメタデータが追加されることがあります。既存のフィールドは引き続き処理し、未知のメタデータは無視してください。

## Python ツールの引数

ツールがホストのコンテキストを必要とする場合は、`context` をキーワード専用引数として宣言します。読み取りでは、`revision`、`action_id`、`storage` などの名前を業務上の入力に使えます。直接読み取る場合、呼び出し元が渡した `storage` が無視されるのは、同名の引数が関数にない場合だけです。

エージェントに登録するアクションでは、`revision` と `action_id` を両方キーワード専用引数として宣言するか、両方省略します。SDK はこれらの引数と `context` をアクションの入力スキーマから除外します。デコレーターは `preview`、`storage`、`version`、`approval_timeout_ms`、`action`、`hash`、`expected_version`、`approve`、`reject` を予約しています。既存の業務入力名を予約したりホスト側の引数に変えたりするにはメジャーリリースが必要です。

## アップグレード後も維持されるもの

- **ストレージ**。認証範囲、ツールの契約、契約バージョンが同じなら、新しい 1.x SDK は以前の 1.x で保存したスレッドを読み込めます。スレッドの内部状態はそのまま保持し、`ThreadStorage.save` でバージョンをアトミックに確認します。スレッドのバージョンは同時書き込みを追跡します。契約バージョンは SDK のリリースとは独立してアプリが設定します。ツールの変更やロールバックの前に[保存済みスレッドの移行](migration.md)を参照してください。
- **HTTP**。文書化された[リクエスト、ステータスコード、応答フィールド](reference/http.md)を引き続き使えます。任意の応答フィールドが増えても受け入れ、構造化されたステータスと[エラー理由](reference/errors.md)で処理を分けます。人が読むメッセージは変わることがあります。
- **ストリーミング**。`text` は暫定的なものとして扱い、`reset` で消去します。最終回答とターンの使用量は SDK のストリームの結果を待って取得します。HTTP では SSE の終了イベント `result` と `error` の両方を処理します。どちらにも使用量は含まれません。チャンクの区切り、タイミング、モデル出力は変わることがあります。
- **MCP**。合意したプロトコルバージョンが同じなら、SDK はツールの公開範囲の確認、読み取り結果の対応付け、ホストによる承認の制御を維持します。アクション成功時の応答には `status` と `text` が含まれます。引き続きホストが呼び出し元を認証し、変更の確定時にアクセス権を確認します。[TypeScript](reference/typescript-mcp.md) と [Python](reference/python-mcp.md) のサーバー仕様を参照してください。
