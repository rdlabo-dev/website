---
title: "移行 · TypeScript"
sourceRevision: 301c7101fc9b83a536f8ebd15111fd30583db576be2fe16b71686aeff18d46b3
---

## 0.3.0 以降の変更点

`preview` または `previewInChat` を使うすべてのアクションに固定の `id` を付けます。例として `tool({ ...options, id: 'booking.update' })` のように指定します。読み取りでは省略できます。指定する ID はエージェントまたは MCP サーバー内ですべて一意でなければなりません。既存のツール名は維持します。

デプロイ前に[保留中の承認と書き込みを確認](../guides/recovery.md#switch-traffic-safely)してください。保存した提案や引き受け済みの書き込みに元のツール ID がない場合、再開時に `thread_conflict` が返ります。書き込みを再試行する前に、アクション ID を使って元のサービスで確認します。

エージェントと MCP では `reconcile` とストレージを引き続き使います。ツールを直接呼び出すこともでき、その場合は既定で直ちに実行されます。共通のハンドラーでは、`revision` と `actionId` が[直接呼び出し](approval.md#define-an-action)で渡されない場合を考慮する必要があります。

エージェントと MCP のアクションでスキーマによる変換を確認します。従来クラスのインスタンスを返していた変換も含め、通常の JSON データを返してください。

## 0.2 から 0.3 へのアップグレード

0.2 から移行する前に、[保留中の書き込みを解決し、安全にストレージを切り替えてください](../guides/recovery.md#switch-traffic-safely)。

### アプリを更新する

[コア SDK](README.md) と利用中の [MCP または認証パッケージ](mcp.md)を一緒にアップグレードします。公開された SDK には Rust ランタイムが含まれます。

読み取りから `kind: ToolKind.Read` を削除します。公開結果には `outputSchema` を指定します。`agent.startThread()` を `agent.thread()` に置き換えます。アクションの引数と必要なストレージを検査できるよう、ツールマップの型は TypeScript に推論させます。NestJS では既存の認証済みルートに [HTTP ハンドラー](../guides/http.md)をマウントします。

MCP 用に `enabled` を明示的に設定します。業務サービスで権限を再確認してください。発行者を変更する前に、古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### Chat Completions エンドポイントを引き続き使う

既存の URL、API キー、モデル ID を再利用します。会話を始める前に接続を変更します。

`openAICompatible`（`@agent-inside/core/provider` からインポート）を置き換えます。`@ai-sdk/openai@4` をインストールし、`createOpenAI` を `@ai-sdk/openai` からインポートして、`createOpenAI({ baseURL, apiKey }).chat(id)` を[モデル](models.md)として渡します。

### 承認が必要な書き込みを移行する

`tools` に読み取りと変更をまとめて登録します。エージェントの各アクションにはプレビューと処理記録の検索（`reconcile`）が必要です。エージェントには永続ストレージ（`storage`）と契約のバージョン（`version`）を指定します。[人による承認](../guides/approval.md)を明示的に求めます。

`kind: ToolKind.Action` と `approval` を削除します。`result.actionId` を使うのは `result.interrupt` がある場合です。この ID を `resume` に `actionId` として渡し、従来の `interruptId` を置き換えます。実行時と処理記録の検索時には `actionId` が `idempotencyKey` に代わります。コミット時は `revision` を使い、従来の `expectedVersion` を置き換えます。

変更を確認または復旧するには[スレッドを開き直します](approval.md#from-a-question-to-a-confirmed-change)。0.2 の判断を 0.3 のアクションに再適用してはいけません。

### その他の変更

| 以前の使い方 | 0.3 での使い方 |
| --- | --- |
| モデルの選択と独立したレビューサービス | 既定では 1 モデルを使います。`reviewer` でレビュアーを変更できます。テキスト専用のレビューには `provider.decisionModel(id)` を使います。[モデル](models.md#choose-a-separate-reviewer)を参照してください。 |
| チャットと再開の HTTP ハンドラー | 質問、判断、復旧を [1 つの認証済みエンドポイント](../guides/http.md)で扱います。 |
| 認証用または個人トークン用の専用ストレージ | ホストで検証済みの本人情報または既存の OAuth 発行者を再利用します。トークン管理は不要です。 |
| 型付き応答と添付ファイル | ターンごとに[ファイルと出力スキーマ](inputs.md#send-an-image)を渡します。アップロード制限はアプリで設定します。 |
| 長時間の会話 | [スレッド](agent.md#agentthread)は直近の会話を一定量だけ保持します。自動要約はありません。 |
| 結果の自動分割 | 業務サービスから 1 ページずつ返し、ツールでカーソルを宣言します。 |
| 専用のトレーシングパッケージ | 進捗コールバックと報告されたトークン使用量。エクスポーターは同梱されません。 |
| フレームワークとデプロイの例 | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) に加え、[test](../../test) と [Playground](../../playground) にサービス、HTTP、SQL、MCP の実行可能な例があります。 |

以前の統合については [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。
