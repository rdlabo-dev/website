---
title: "移行 · Python"
sourceRevision: 51e0d58e0743eb5d9b2c86b3c651f4ea7e560f5de2de81ca1820bc1dbb522b32
---

## 0.3.0 以降の変更点

`preview` または `preview_in_chat` を使うすべてのアクションに固定の `id` を付けます。例として `@tool(id="booking.update", preview=quote, reconcile=lookup)` のように指定します。読み取りでは省略できます。指定する ID はエージェントまたは MCP サーバー内ですべて一意でなければなりません。既存のツール名は維持します。

デプロイ前に[保留中の承認と書き込みを確認](../guides/recovery.md#switch-traffic-safely)してください。保存した提案や引き受け済みの書き込みに元のツール ID がない場合、再開時に `thread_conflict` が返ります。書き込みを再試行する前に、アクション ID を使って元のサービスで確認します。

エージェントと MCP では `reconcile` とストレージを引き続き使います。ツールを直接呼び出すこともでき、その場合は既定で直ちに実行されます。共通のハンドラーでは、`revision` と `action_id` が[直接呼び出し](approval.md#define-an-action)で渡されない場合を考慮する必要があります。

Python のアクションで、業務用の引数に `preview` や `hash` という名前があれば変更します。SDK はこれらの名前を直接呼び出し用に予約しています。ツール入力の既定値も検証されるようになりました。たとえば `guests: int = 2` を使い、`guests: int = "2"` は避けてください。

Pydantic の `Annotated` の制約、バリデーター、シリアライザーを確認します。直接呼び出しでは引数名を使います。エージェントと MCP は入力エイリアスを使い、シリアライズ済みの結果を受け取ります。

## 0.2 から 0.3 へのアップグレード

0.2 から移行する前に、[保留中の書き込みを解決し、安全にストレージを切り替えてください](../guides/recovery.md#switch-traffic-safely)。

### アプリを更新する

[agent-inside](README.md) をアップグレードし、必要に応じて [MCP オプション](mcp.md)も追加します。wheel には Rust ランタイムが含まれます。

型付き検索関数に `@tool()` デコレーターを付けます。docstring と戻り値の型注釈は残します。デコレーターを付けた関数を `Agent(model, tools=[...])` に渡します。追加の質問には `agent.thread()` を使います。

MCP 用に `enabled` を明示的に設定します。業務サービスで権限を再確認してください。発行者を変更する前に、古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### Chat Completions エンドポイントを引き続き使う

既存の URL、API キー、モデル ID を再利用します。会話を始める前に接続を変更します。

`agent-inside[chat]` オプションを `agent-inside` と `openai` に置き換えます。`openai_compatible` の代わりに `create_openai` を `agent_inside.providers` からインポートします。`AsyncOpenAI` クライアントに `base_url` と `api_key` を設定し、`create_openai(client)(model_id)` を[モデル](models.md)として渡します。

### 承認が必要な書き込みを移行する

`tools` に読み取りと変更をまとめて登録します。エージェントの各アクションにはプレビューと処理記録の検索（`reconcile`）が必要です。エージェントには永続ストレージ（`storage`）と契約のバージョン（`version`）を指定します。[人による承認](../guides/approval.md)を明示的に求めます。

`actions` と `contract_version` を `tools` と `version` に置き換えます。実行ごとの `operation` と `journal` は保存済みのスレッドに置き換えます。`context`、`revision`（旧 `expected_version`）、`action_id` をキーワード専用引数として受け取ります。`action_id` で書き込みの重複を防ぎ、処理記録を検索します。

変更を確認または復旧するには[スレッドを開き直します](approval.md#from-a-question-to-a-confirmed-change)。0.2 の判断を 0.3 のアクションに再適用してはいけません。

### その他の変更

| 以前の使い方 | 0.3 での使い方 |
| --- | --- |
| モデルの選択と独立したレビューサービス | 既定では 1 モデルを使います。`reviewer` でレビュアーを変更できます。テキスト専用のレビューには `provider.decision_model(id)` を使います。[モデル](models.md#choose-a-separate-reviewer)を参照してください。 |
| チャットと再開の HTTP ハンドラー | 質問、判断、復旧を [1 つの認証済みエンドポイント](../guides/http.md)で扱います。 |
| 認証用または個人トークン用の専用ストレージ | ホストで検証済みの本人情報または既存の OAuth 発行者を再利用します。トークン管理は不要です。 |
| 型付き応答と添付ファイル | ターンごとに[ファイルと出力スキーマ](inputs.md#send-an-image)を渡します。アップロード制限はアプリで設定します。 |
| 長時間の会話 | [スレッド](agent.md#agentthread)は直近の会話を一定量だけ保持します。自動要約はありません。 |
| 結果の自動分割 | 業務サービスから 1 ページずつ返し、ツールでカーソルを宣言します。 |
| トレーシング | `on_progress` と報告されたトークン使用量を使います。エクスポーターは同梱されません。 |

以前の統合については [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。
