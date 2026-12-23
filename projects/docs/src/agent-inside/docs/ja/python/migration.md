---
title: "Python 移行ガイド"
sourceRevision: 5f8cde6ac1978223b1f6545863f80e02a29eada2c9dfd71ba444f66fc0f170d1
---

## 0.5.0 からのアップグレード

`agent_inside` の [`AgentError`](../guides/recovery.md#stopped-turns) を捕捉します。ターンの停止時には `reason` と `limit_reason` を使います。HTTP と SSE のクライアントを更新し、`max_steps` と `limit` を区別して、任意の `limitReason` を読み取り、従来の `failed` や空の 500 応答に代わる `error` を処理します。`limit` と `max_steps` の [JSON 応答](../guides/http.md#http-status-codes)は 429 から 422 に変わりました。これらの停止に対する自動バックオフは削除します。ストリーミングクライアントには引き続きエラーイベントが届きます。

呼び出しとカスタムプロバイダーで、ファイルのタプルを[添付ファイルの辞書](inputs.md#files)に置き換えます。提案のフィールドを読み取る前に `result.status` で `Result` のユニオン型を絞り込みます。直接のインスタンス生成と `isinstance(value, Result)` による確認は削除します。エージェントや MCP に登録する各ツールには、空白以外の文字を含む docstring を付けます。検証用のエイリアスを使う場合は、入力ごとに一意の文字列を指定してください。

`approve=key` と `reject=key` をそれぞれ `action_id=key, action="approve"` と `action_id=key, action="reject"` に置き換えます。2 つの値を、範囲を限定したストレージとコンテキストとともに `agent.run` またはアクション関数へ渡します。変更用ツールに `action` という業務用の引数があれば改名します。通信時の名前は Pydantic のエイリアスで維持します。

[HTTP クライアント](../guides/http.md)とサーバーを一緒に更新します。リクエスト本文で `actionId` と `action` を送ります。旧形式の判断リクエスト本文には HTTP 400 が返ります。既存の提案の ID と有効期限は変わりません。MCP ホストのコールバックは引き続き真偽値を返します。

## 0.4.0 からのアップグレード

`agent.thread()` を[エージェントの呼び出し](agent.md#thread)に置き換えます。エージェント作成時の `storage` は削除し、`handle` を含む各呼び出しで、認証済みのユーザーとリソースに範囲を限定して渡します。単発の読み取りでは省略します。メモリ上だけで会話を続ける場合でもストレージを渡し、返された `thread_id` を保持します。

| v0.4.0 | 現在 |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

各呼び出しを await します。呼び出しごとの制限には `token_budget` と `approval_timeout_ms` を使います。

追加の質問には SDK が生成した UUID を使います。独自の ID を使っている場合、まず SDK で処理記録や結果が不確かな書き込みを復元してから、ID を指定せずに新しい会話を始めます。アプリ独自の ID との対応はアプリで管理します。[トラフィックを切り替える前に既存の提案と書き込みを確認します](../guides/recovery.md#switch-traffic-safely)。

[ストレージと連携先の ID の制限](../guides/approval.md#upgrading-existing-integrations)を確認します。新しいアクション ID は現在 76 文字の不透明な文字列です。

[HTTP](../guides/http.md) では、判断の送信に使っていた 3 フィールドを `actionId` と `action` に置き換えます。`status` と `output` を読み取り、SSE の `error` イベントを処理します。ターンのログフィルターでは `resume` を `approve` と `reject` に置き換えます。

## 結果と失敗を処理する

`finish_reason` と `action_status` を [`result.status`](agent.md#async-run) に置き換えます。応答は `completed`、書き込み完了は `executed`、提案の拒否は `rejected` です。テキスト、型付き回答、公開用の確認メッセージは `output` から読み取ります。有効なスレッドに現在の提案も処理記録もなければ、復元時に `None` が返ります。

トークン数は[ターンのログ](../guides/context.md#observing-calls)で確認します。`outcome_unknown` は結果として扱い、書き込みを再試行する前に元のサービスで確認します。

## アクションを直接呼び出す

エージェントにはモデルが必須になりました。フォームで名前を指定して提案する処理を[アクションの呼び出し](approval.md#call-an-action-as-a-function)に置き換えます。MCP の承認コールバックは、信頼できるコンテキストとともに承認待ちの結果を直接受け取ります。呼び出し元に範囲を限定したストレージファクトリーを渡してください。

関数、フォーム、MCP では、固定のツール ID を使って単一のアクションを保存するようになりました。アップグレード前に、これらの経路の承認待ちの提案は旧版で処理を終えるか、期限切れを待ちます。古い処理記録は旧版で復元します。結果が不確かな書き込みは、次の変更を求める前に元の処理記録と照合します。新しい MCP の提案は、サーバーバージョンを指定して[アクションから復元します](mcp.md#recover-a-lost-reply)。

## 見積もりと承認を分ける

`preview_in_chat` を `preview` に置き換えます。料金の質問には、料金計算の関数を共有して公開フィールドだけを返す読み取りを登録します。アクセス権は個別に確認します。MCP に含めるのは、そのクライアントに公開してよい場合だけです。

見積もりは通常の読み取りと同じ手順で処理します。アクションを使える場合、SDK は照会後に生成された回答ごとに、完了したと誤って伝えていないかもレビューします。レビュアーが見落とす可能性があるため、変更を保存したと表示するときは、完了したアクションの処理記録を使います。

保存済みのスレッドでは許可されたツール名を確認します。同じカタログを維持するには、同じ権限で読み取りを `preview_<name>` として登録します。意味が変わらなければ、アクションのツール ID と契約バージョンは維持します。

## 承認待ちの提案を読み取る

最初の提案でも条件の変更時でも `result.status == "pending"` を確認します。従来の終了理由 `interrupted` と、`result.interrupt`、`result.preview` プロパティは削除されました。結果から直接 `tool_id`、`summary`、`changes`、`warnings`、`expires_at` を読み取り、[提案を表示して判断を求めます](approval.md#confirm-or-decline)。

[JSON と SSE のクライアント](../guides/http.md#waiting-for-approval)とログフィルターを `pending` に対応させます。HTTP では最上位のフィールドに camelCase を使います。

## エラー処理をアプリに移す

ツール定義とログフィルターから `reconcile` を削除します。読み取り、プレビュー、承認の確認、書き込みでは、アクションや `agent.run()` の呼び出し箇所で例外を捕捉します。承認する前にスレッド ID と `action_id` を保存します。

チャットの処理記録は引き続き元の登録内容で復元できます。引き受け記録だけがあり処理記録がない場合、`restore()` はサービスに問い合わせずに `outcome_unknown` を返すようになりました。次の変更を提案する前に[元の操作を確認](../guides/recovery.md#verify-the-receipt)してください。SDK はこの書き込みを再試行しません。

## 直接呼び出しのプレビューを移行する

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview=False` を設定します。関数を即時実行すると、スレッドのストレージを使わずに検証済みの業務結果を返します。

未使用のハッシュは破棄します。[関数を呼び出して](approval.md#call-an-action-as-a-function)新しい提案を表示します。表示した `action_id` を同じ経路で送信します。条件が変わった場合は改めて確認します。

## 0.3.0 以降の変更点

`preview` を使うすべてのアクションに `@tool(id="booking.update", preview=quote)` のように固定の `id` を付けます。読み取りでは省略できます。指定する ID はエージェントまたは MCP サーバー内ですべて一意でなければなりません。既存のツール名は維持します。

デプロイ前に[保留中の承認と書き込みを確認](../guides/recovery.md#switch-traffic-safely)してください。保存した提案や引き受け済みの書き込みに元のツール ID がない場合、SDK は例外を送出し、ターンのロガーを設定していれば `thread_conflict` が記録されます。書き込みを再試行する前に、アクション ID を使って元のサービスで確認します。

ツールの入力では既定値も検証するようになりました。たとえば `guests: int = "2"` を `guests: int = 2` に変更します。

Pydantic の `Annotated` の制約、バリデーター、シリアライザーを確認します。直接呼び出しでは引数名を使います。エージェントと MCP は入力エイリアスを使い、シリアライズ済みの結果を受け取ります。

## 0.2 から 0.3 へのアップグレード

0.2 から移行する前に、[保留中の書き込みを解決し、安全にストレージを切り替えてください](../guides/recovery.md#switch-traffic-safely)。

### アプリを更新する

[agent-inside](README.md) をアップグレードし、必要に応じて [MCP オプション](mcp.md)も追加します。wheel には Rust ランタイムが含まれます。

型付きの照会関数に `@tool()` を付けます。docstring と戻り値の型注釈は残します。デコレーターを適用した関数を `Agent(model, tools=[...])` に渡します。

MCP 用に `enabled` を明示的に設定します。業務サービスで権限を再確認してください。発行者を変更する前に、古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### Chat Completions エンドポイントを引き続き使う

既存の URL、API キー、モデル ID を再利用します。会話を始める前に接続を変更します。

`agent-inside[chat]` オプションを `agent-inside` と `openai` に置き換えます。`openai_compatible` の代わりに `create_openai` を `agent_inside.providers` からインポートします。`AsyncOpenAI` クライアントに `base_url` と `api_key` を設定し、`create_openai(client)(model_id)` を[モデル](models.md)として渡します。

### 承認が必要な書き込みを移行する

`tools` に読み取りと変更をまとめて登録します。エージェントの各アクションにはプレビューが必要です。エージェントには契約の `version` を設定し、呼び出しごとに永続ストレージ `storage` を渡します。[人による承認](../guides/approval.md)を明示的に求めます。

`actions` と `contract_version` を `tools` と `version` に置き換えます。実行ごとの `operation` と `journal` は保存済みのスレッドに置き換えます。`context`、`revision`（旧 `expected_version`）、`action_id` をキーワード専用引数として受け取ります。`action_id` で書き込みの重複を防ぎ、処理記録を検索します。

変更を確認または復旧するには[スレッドを開き直します](approval.md#confirm-or-decline)。0.2 の判断を 0.3 のアクションに再適用してはいけません。

### その他の変更

| 以前の使い方 | 0.3 での使い方 |
| --- | --- |
| モデルの選択と独立したレビューサービス | 既定では 1 モデルを使います。`reviewer` でレビュアーを変更できます。テキスト専用のレビューには `provider.decision_model(id)` を使います。[モデル](models.md#choose-a-separate-reviewer)を参照してください。 |
| チャットと再開の HTTP ハンドラー | 質問、判断、復旧を [1 つの認証済みエンドポイント](../guides/http.md)で扱います。 |
| 認証用または個人トークン用の専用ストレージ | ホストで検証済みの本人情報または既存の OAuth 発行者を再利用します。トークン管理は不要です。 |
| 型付き応答と添付ファイル | ターンごとに[ファイルと出力スキーマ](inputs.md#send-an-image)を渡します。アップロード制限はアプリで設定します。 |
| 長時間の会話 | [スレッド](agent.md#thread)は直近の会話を一定量だけ保持します。自動要約はありません。 |
| 結果の自動分割 | 業務サービスから 1 ページずつ返し、ツールでカーソルを宣言します。 |
| トレーシング | `on_progress` と報告されたトークン使用量を使います。エクスポーターは同梱されません。 |

以前の統合については [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。
