---
title: "Python 移行ガイド"
sourceRevision: "a5274955a41aacf2024ed85c6f1697a474aea331ed416895009e31e530f1ff4c"
---

**モデルによるレビューがあるバージョンから移行する場合**は、[レビュアーの設定を削除](../reference/python-models.md#migrate-from-model-review)し、アプリが変更内容をどう確認するか見直してください。モデルを 3 段階に分ける場合は、別の `router` で質問を分類できます。

インストール済みのバージョンから読み始めてください。スレッドを永続化している場合は環境を切り替える前に保存形式の変更を確認します。

## 0.7.x からの移行

アクションでは、[`action_id` と承認済みリビジョンを併せて確認](../migration.md#check-approval-separately-from-the-operation-id)し、[古いリビジョンで書き込む前に `VersionConflictError` を送出](../migration.md#report-a-stale-revision-before-writing)します。[大きな ID には文字列を使います](../migration.md#preserve-numeric-action-inputs)。

アクションを直接呼び出して提案する場合、保存済みの提案を承認するときも含め、JSON として入力を検証するようになりました。たとえば `date | str` 型の引数に ISO 形式の日付文字列を渡すと、`date` として受け取る場合があります。直接の読み取りと `preview=False` での即時実行には、引き続き Python の検証を使います。これによって動作が変わる場合は、アップグレード前に旧 SDK で承認待ちの提案を処理し、ツールの契約バージョンを変更します。

最終結果だけが必要なら引き続き `agent.run()` を使います。SDK は `on_progress` を受け付けなくなりました。進捗を表示するには [`agent.stream()` のイベントを順に処理](agent.md#track-the-agent-loop)し、同じターンの結果は `streamed.result` を await して取得します。

[HTTP イベントストリーム](../reference/http.md#streaming)では、各 `progress` イベントの JSON オブジェクトから `stage` と任意の `description` を読み取ります。すべてのサーバーの更新が済むまでは、ステージ名だけの文字列にも対応してください。新しい `tool` と `preview` はツールの選択と提案の準備を示します。最終回答だけを表示するクライアントは `text` と `reset` を無視できます。

`Agent` の作成時にツール、モデル、バージョンを設定します。呼び出しごとに利用可否を変えるには `enabled` を使います。独自モデルでは `run()` と `stream()` の両方に対して `generate` を実装します。エージェントは独自の `generate_stream` メソッドを選択しなくなりました。

質問と回答の合計が履歴の上限を超えても、`restore()` は直近の完了済みの回答を `output` に返すようになりました。構造化された回答を保存するとき、SDK は内部のスレッド状態に形式を記録します。保存を始める前に、そのストレージを読み取るすべての SDK を更新してください。旧 SDK ではこのようなスレッドを読み込めない場合があります。

## 0.6.x からの移行

### スレッド ID で会話を続ける

アプリが `agent.run()` に渡していた質問と回答の組を削除します。SDK は保存済みのスレッドからだけ会話履歴を読み取るようになりました。

- [会話を続ける](agent.md#run-the-agent)には最初のターンから `storage` を渡します。追加の質問ごとに返された `thread_id` と同じストレージを渡します。
- 画面で選択した人数などの[一時的な情報](agent.md#give-the-model-information-from-your-app)は必要なターンで `ephemeral` に渡します。

SDK は他のチャットサービスの会話記録を取り込みません。過去のメッセージはアプリに保持し、新たなやり取りは新しいスレッドで始めます。

### 新旧のスナップショットを分ける

旧 SDK と元のストレージで承認待ちの提案を処理し、結果が不明な書き込みを確認します。新規スレッドは別の名前空間に保存します。新 SDK では要約の有無を問わず古いスナップショットを読み取れません。[環境の切り替えとロールバック](../migration.md#incompatible-storage-formats)を参照してください。

### 独自のストレージを更新する

[`ThreadStorage` プロトコル](../reference/python-storage.md#load-and-save)の非同期メソッドは `load` と `save` の 2 つになりました。組み込みアダプターは両方を実装済みです。

| 0.6.1 での動作 | 変更点 |
| --- | --- |
| `with_lock` | SDK はこのメソッドを呼び出さなくなりました。同時更新は `save` で処理します。 |
| `load(key)` は既存のスレッドを文字列で返していた | `load(thread_id)` は `Thread` を返し、存在しなければ `None` を返します。 |
| `save(key, data)` は文字列を置き換えていた | `save(thread_id, thread, added)` はバージョンの確認と次のバージョンのコミットをアトミックに行います。 |
| SDK が既定でキーに接頭辞を付けていた | 独自のストレージには元のスレッド ID が渡ります。アダプターでアクセスを認可済みユーザーとリソースに限定します。 |

0.6.0 の行コンテキストマネージャーもこの 2 メソッドに置き換えます。

バージョン 0 ではスレッドが存在しないときだけ作成し、それ以外ではバージョンの一致を求めます。`version + 1` をコミットし、成功なら `True` を返します。`False` を返すのは競合時だけです。ストレージ障害時は例外を送出します。

### 復元結果を確認する

チャットを復元すると読み取り専用エージェントでも `history` と最新の保存済み結果が返ります。現在の結果がなければ `status` が `None` であることを確認します。単独のツールの復元では、有効なスレッドに現在の操作がなければ従来どおり `None` が返ります。[HTTP での復元](../reference/http.md#requests)は JSON と SSE の両方で過去のメッセージを返します。移行前に会話へのアクセス、キャッシュ、ログ記録を確認してください。

[長い会話](../reference/context.md#long-conversations)では履歴圧縮のためにモデルの追加呼び出しが必要になる場合があります。

## 0.5.0 からの移行

### ターンが停止した場合の処理

[`AgentError`](../reference/errors.md#when-a-turn-stops) を `agent_inside` から捕捉し、`reason` と `limit_reason` を確認します。HTTP と SSE クライアントでは `max_steps` と `limit` を区別し、任意の `limitReason` を読み取り、`error` を処理します。従来の `failed` や空の 500 応答を前提としないでください。[JSON の応答ステータス](../reference/http.md#http-status-codes)は `limit` と `max_steps` で 429 から 422 に変わりました。これらの停止に対する自動バックオフを削除します。ストリーミングクライアントには引き続きエラーイベントが届きます。

### 添付ファイルとツールの型注釈を更新する

呼び出しとカスタムプロバイダーではファイルのタプルを[添付ファイルの辞書](agent.md#attach-images-and-pdfs)に置き換えます。提案のフィールドを読む前に `Result` のユニオン型を `result.status` で絞り込みます。直接のインスタンス化と `isinstance(value, Result)` の確認は削除します。エージェントや MCP に登録する全ツールに空でない docstring を付けます。入力の検証用エイリアスにはそれぞれ一意の文字列を使います。

### アクション ID と一緒に判断を送る

`approve=key` を `action_id=key, action="approve"` に、`reject=key` を `action_id=key, action="reject"` に置き換えます。変更ツールに `action` という業務用引数があれば改名します。通信時の名前は Pydantic のエイリアスで維持できます。
`agent.run` やアクション関数の呼び出しには範囲を限定したストレージとコンテキストを添えます。

### HTTP クライアントとサーバーを同時に更新する

[HTTP エンドポイント](../examples/http.md)の両側を 1 回のデプロイで更新します。本文に `actionId` と `action` を含めて送ります。旧形式の判断には HTTP 400 が返ります。MCP ホストのコールバックは引き続き真偽値を返します。

## 0.4.0 からの移行

### スレッドのメソッドをエージェントの呼び出しに置き換える

`agent.thread()` を[エージェントの呼び出し](agent.md#run-the-agent)に置き換えます。エージェント作成時の `storage` は削除し、`handle` を含む各呼び出しで認証済みユーザーとリソースに範囲を限定したストレージを渡します。単発の照会で `storage` を省略できるのはアクションの登録がない場合だけです。アクションがあれば照会を含む全呼び出しでストレージが必要です。メモリ上で会話を続ける場合もストレージを渡して返された `thread_id` を保持します。

| v0.4.0 | 現行 SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

呼び出しごとに `await` を使い、`token_budget` と `approval_timeout_ms` で呼び出し単位の制限を設定します。

### 保存済み ID と HTTP リクエストを確認する

追加の質問には SDK が生成した UUID を使います。独自 ID を使っていた場合、旧環境で処理記録と結果が不明な書き込みを確認してから ID なしで新しい会話を始めます。アプリ独自の ID との対応はアプリで管理します。

アクション ID は不透明な文字列として扱います。現在の長さは 76 文字です。冪等性キーと処理記録 ID にはテキスト型の列を使い、連携先の長さ制限も確認します。承認のタイムアウトを変更する前に、スレッドを再開できる全ワーカーを更新します。古いランタイムは有効期間のフィールドを拒否する場合があります。

[HTTP](../examples/http.md) では判断の 3 フィールドを `actionId` と `action` に置き換えます。`status` と `output` を読み、SSE の `error` イベントを処理します。ターンのログフィルターでは `resume` を `approve` と `reject` に置き換えます。

## アプリを更新する

古い API を使う箇所を一つずつ確認します。

### 結果と失敗を処理する

`finish_reason` と `action_status` を [`result.status`](../reference/python-agent.md#async-agentrun) に置き換えます。回答は `completed`、書き込み完了は `executed`、提案の拒否は `rejected` です。テキスト、型付き回答、公開用の確認メッセージは `output` から読み取ります。

トークン数は[ターンのログ](../reference/logging.md)で確認します。`outcome_unknown` は結果として扱い、書き込みを再試行する前に元のサービスを確認します。

### アクションを直接呼び出す

エージェントにはモデルが必須になりました。アクションを名前で選ぶフォームの提案は[アクションの直接呼び出し](approval.md#test-what-happens-when-the-price-changes)に置き換えます。MCP の承認コールバックは承認待ちの結果と信頼できるコンテキストを直接受け取ります。呼び出し元に範囲を限定したストレージファクトリーを渡してください。

関数呼び出し、フォーム、MCP はそれぞれ固定のツール ID で単一のアクションを保存します。[新しい MCP の提案をアクションから復元する](../examples/python-mcp.md#recover-a-missed-response)にはサーバーバージョンを渡します。

### 見積もりと承認を分ける

`preview_in_chat` を `preview` に置き換えます。料金の質問には同じ計算処理を使って公開フィールドだけを返す照会を登録します。アクセス権は個別に確認し、MCP クライアントが必要とする場合だけ MCP に登録します。

見積もりは通常の照会として扱います。変更を保存済みと表示するのは、サービスが処理記録を返した場合だけです。

保存済みスレッドで許可されたツール名を確認します。一覧を維持するには同じ権限で照会を `preview_<name>` として登録します。操作の意味が同じならツール ID と契約バージョンを維持します。

### 承認待ちの提案を読み取る

初回の依頼時も条件変更時も `result.status == "pending"` を確認します。終了理由 `interrupted` と `result.interrupt`、`result.preview` は削除されました。結果から直接 `tool_id`、`summary`、`changes`、`warnings`、`expires_at` を読み取り、[提案を表示して判断を求めます](approval.md#approve-or-reject)。

[JSON と SSE クライアント](../reference/http.md#pending-approval)とログフィルターを `pending` に対応させます。HTTP の最上位フィールドは camelCase です。

### アプリでエラーを処理する

ツール定義とログフィルターから `reconcile` を削除します。照会、プレビュー、承認確認、書き込みの例外はアクションや `agent.run()` の呼び出し箇所で捕捉します。承認前にスレッド ID と `action_id` を保存します。

互換性のあるスナップショットでは元のツール登録でチャットの処理記録を復元します。書き込みの実行権を取得した記録しかない場合、`restore()` はサービスに問い合わせずに `outcome_unknown` を返します。次の変更を提案する前に[元の操作を確認](../reference/errors.md#when-the-outcome-is-unknown)してください。SDK は書き込みを再試行しません。

### 直接呼び出しのプレビューを移行する

アクションは既定で承認を求めます。範囲を限定した `storage` を関数やエージェントに渡します。`preview=False` を設定できるのは、アプリが即時実行を許可した場合の信頼できるホストコードだけです。関数を即時実行すると結果は検証後に返され、スレッドに保存されません。

未使用のハッシュを破棄します。[関数を呼び出して](approval.md#test-what-happens-when-the-price-changes)新しい提案を表示します。表示した `action_id` を同じ経路で送ります。条件が変わったら改めて判断を求めます。

## 0.3.0 以降の変更点

### デプロイをまたいでアクションを識別する

`preview` を使う全アクションに固定の `id` を設定します。例は `@tool(id="booking.update", preview=quote)` です。照会では省略できます。ID はエージェントまたは MCP サーバー内で一意にします。既存のツール名は維持してください。

### デプロイ前に保留中の書き込みを確認する

デプロイ前に[承認待ちの提案と書き込みを確認](../migration.md#switch-environments-safely)します。保存された提案や実行権を取得済みの書き込みに元のツール ID がない場合、SDK は例外を送出し、ロガーが設定されていれば `thread_conflict` を記録します。書き込みの再試行前にアクション ID で元のサービスを確認します。

### 入力の検証を確認する

SDK はツール入力の既定値も検証します。たとえば `guests: int = "2"` を `guests: int = 2` に変更します。
Pydantic の `Annotated` の制約、バリデーター、シリアライザーを確認します。直接呼び出しは引数名を使います。エージェントと MCP は入力エイリアスを使い、シリアライズ済みの結果を受け取ります。

## 0.2 から 0.3 への移行

0.2 から移行する前に、[保留中の書き込みを解決し、ストレージを安全に切り替えます](../migration.md#switch-environments-safely)。

### アプリを更新する

[agent-inside](README.md) を更新し、必要に応じて [MCP の追加依存パッケージ](../examples/python-mcp.md)を入れます。wheel には Rust ランタイムが含まれます。

型付きの照会関数に `@tool()` を付け、docstring と戻り値の型注釈は残します。デコレーターを適用した関数を `Agent(model, tools=[...])` に渡します。

MCP では `enabled` を明示的に設定し、業務サービスで権限を再確認します。発行者を切り替える前に古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### モデルのルーティングを移行する

バージョン 0.3 では自動ルーティングが削除されました。現行 SDK では [3 つのモデル](agent.md#route-questions-by-difficulty)を `model` に渡すと質問ごとに振り分けられます。
SDK は `routine.generate` で質問を分類し、選択したモデルで呼び出しの提案や回答を生成します。独自のアダプターから古い `tier` 引数を削除します。

### Chat Completions エンドポイントを引き続き使う

URL、API キー、モデル ID を再利用します。会話を始める前に接続設定を更新します。

`agent-inside[chat]` を `agent-inside` と `openai` に置き換えます。`openai_compatible` は `create_openai`（`agent_inside.providers` からインポート）に置き換えます。`base_url` と `api_key` を `AsyncOpenAI` に設定し、`create_openai(client)(model_id)` を[モデル](agent.md#choose-a-model-for-the-task)として渡します。

### 承認が必要な書き込みを移行する

`tools` に照会と変更をまとめて登録します。エージェントの各アクションにはプレビューが必要です。エージェントに契約の `version` を設定し、呼び出しごとに永続ストレージ `storage` を渡します。明示的に[ユーザーの承認](approval.md)を得ます。

`actions` と `contract_version` を `tools` と `version` に置き換えます。実行ごとの `operation` と `journal` の代わりに保存済みスレッドを使います。`context`、`revision`（旧 `expected_version`）、`action_id` はキーワード専用引数で受け取ります。`action_id` を書き込みの重複防止と処理記録の照会に使います。

[スレッドを開き直して](approval.md#approve-or-reject)変更を確認または復旧します。0.2 の判断を 0.3 のアクションに適用してはいけません。

### その他の変更

| 以前の動作 | 0.3 の動作 |
| --- | --- |
| チャットと再開で HTTP ハンドラーが別々 | [1 つの認証済みエンドポイント](../examples/http.md)で質問、判断、復旧を扱います。 |
| 個別の認証や個人トークンの保存 | トークンを別途管理せず、ホストで検証した本人情報や既存の OAuth 発行者を再利用します。 |
| 型付き回答と添付ファイル | ターンごとに[ファイルと出力スキーマ](agent.md#attach-images-and-pdfs)を渡し、アプリでアップロード制限を適用します。 |
| 長い会話 | [スレッド](agent.md#run-the-agent)に直近のやり取りを一定量だけ保持します。自動要約はありません。 |
| 結果の自動ページ分割 | 業務サービスから 1 ページずつ返し、ツールにカーソルを宣言します。 |
| トレーシング | `agent.stream()` の進捗イベントと報告されたトークン数を使います。エクスポーターは同梱されません。 |

以前の連携は [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。
