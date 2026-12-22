---
title: "0.2 から 0.3 へのアップグレード"
sourceRevision: 55c294c4b942a785f08b92f8f6be36f791e111590dc528f33b30eeabc7abe7c9
---

0.2 から移行する前に、[保留中の書き込みを解決し、安全にストレージを切り替えてください](../concepts/recovery.md#switch-traffic-safely)。

## アプリを更新する

[agent-inside](README.md) をアップグレードし、必要に応じて [MCP オプション](mcp.md)も追加します。wheel には Rust ランタイムが含まれます。

型付き検索関数に `@tool()` デコレーターを付けます。docstring と戻り値の型注釈は残します。デコレーターを付けた関数を `Agent(model, tools=[...])` に渡します。追加の質問には `agent.thread()` を使います。

MCP 用に `enabled` を明示的に設定します。業務サービスで権限を再確認してください。発行者を変更する前に、古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### Chat Completions エンドポイントを引き続き使う

エンドポイント URL、API キー、モデル ID はそのまま使います。最初の会話を始める前に古い接続を置き換えてください。

`agent-inside[chat]` オプションを `agent-inside` と `openai` に置き換えます。`openai_compatible` の代わりに `create_openai` を `agent_inside.providers` からインポートします。`AsyncOpenAI` クライアントに `base_url` と `api_key` を設定し、`create_openai(client)(model_id)` を[モデル](models.md)として渡します。

### 承認が必要な書き込みを移行する

新しい操作では、`tools` に読み取りと変更をまとめて登録します。プレビュー、処理記録の検索（`reconcile`）、永続化した `storage`、契約の `version` を用意してください。変更には必ず明示的な承認が必要です。

`actions` と `contract_version` を `tools` と `version` に置き換えます。実行ごとの `operation` と `journal` は保存済みのスレッドに置き換えます。`context`、`revision`（旧 `expected_version`）、`action_id` をキーワード専用引数として受け取ります。`action_id` で書き込みの重複を防ぎ、処理記録を検索します。

変更を確認または復旧するには[スレッドを開き直します](drafts.md#from-a-question-to-a-confirmed-change)。0.2 の判断を 0.3 のアクションに再適用してはいけません。

### その他の変更

| 以前の使い方 | 0.3 での使い方 |
| --- | --- |
| アプリ、チャット、MCP で公開する関数 | 型付きの読み取りを 1 つ用意します。MCP への公開は明示的に有効にします。 |
| モデルの選択と独立したレビューサービス | 既定では 1 モデルを使います。`reviewer` でレビュアーを変更できます。テキスト専用のレビューには `provider.decision_model(id)` を使います。[モデル](models.md#choose-a-separate-reviewer)を参照してください。 |
| アクションの直接実行やホストの承認ジャーナル | [モデルなしのエージェント](drafts.md)でプレビュー、明示的な承認、処理記録の復旧を行います。 |
| チャットと再開の HTTP ハンドラー | 質問、判断、復元を 1 つの認証済みエンドポイントで扱います。 |
| 認証用または個人トークン用の専用ストレージ | ホストで検証済みの本人情報または既存の OAuth 発行者を再利用します。トークン管理は不要です。 |
| 型付き応答と添付ファイル | ターンごとに[ファイルと出力スキーマ](models.md#send-an-image)を渡します。アップロード制限はアプリで設定します。 |
| 長時間の会話 | 直近の会話を一定量だけ保持します。自動要約はありません。 |
| 結果の自動分割 | 業務サービスから 1 ページずつ返し、ツールでカーソルを宣言します。 |
| トレーシング | `on_progress` と報告されたトークン使用量を使います。エクスポーターは同梱されません。 |

以前の統合については [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。
