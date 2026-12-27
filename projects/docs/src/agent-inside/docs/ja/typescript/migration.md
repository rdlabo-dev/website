---
title: "TypeScript 移行ガイド"
sourceRevision: "9cee3ee919ad0afc51f7d108550ca43ef64d92b59bd4ae7758b5d9a4c209b1e5"
---

**モデルによるレビューがあるバージョンから移行する場合**は、[レビュアーの設定を削除](../reference/typescript-models.md#migrate-from-model-review)し、アプリが変更内容をどう確認するか見直してください。モデルを 3 段階に分ける場合は、別の `router` で質問を分類できます。

SDK のアップグレードやツールの契約変更の前に、保留中の操作とストレージに関する[共通の移行手順](../migration.md#switch-environments-safely)を確認してください。このガイドでは移行元のバージョン別に TypeScript コードとデータ形式の変更を説明します。

アプリのディレクトリでインストール済みのバージョンを確認します。

```sh
npm ls @agent-inside/core @agent-inside/mcp
```

表のインストール済みバージョンから順に下に向かって確認します。たとえば 0.5.0 を使っている場合は判断の送信方法を更新し、続いて 0.6.x のストレージと復旧に関する変更を確認します。

| インストール済みバージョン | 主な変更 | 確認事項 |
| --- | --- | --- |
| [0.2](#migrate-from-02-to-03) | ツールの登録と承認 | 以前の承認が新しい提案に適用されないこと |
| [0.3.0](#changes-since-030) | 操作の識別 | デプロイ後も保存済みの操作を識別できること |
| [0.4.0](#migrate-from-040) | 会話の継続と復元 | スレッド ID で元の会話を再び開けること |
| [0.5.0](#migrate-from-050) | 判断の送信とエラー処理 | ユーザーに表示した提案の ID を送っていること |
| [0.6.x](#migrate-from-06x) | ストレージと履歴 | 新旧のストアが分かれており、会話を復元したときに最後の回答が 1 回だけ表示されること |
| [0.7.x](#migrate-from-07x) | アクションの確認とリアルタイムの進捗 | 承認と古いリビジョンの扱いを確認し、最終結果を待つ |

該当バージョンの変更を確認したら[アプリを更新](#update-your-app)し、テスト用の予約で[移行結果を検証](#verify-the-migration)します。

## 0.7.x からの移行

アクションでは、[`actionId` と承認済みリビジョンを併せて確認](../migration.md#check-approval-separately-from-the-operation-id)し、[古いリビジョンで書き込む前に `VersionConflictError` を送出](../migration.md#report-a-stale-revision-before-writing)します。[大きな ID には文字列を使います](../migration.md#preserve-numeric-action-inputs)。

最終結果だけが必要なら引き続き `agent.run()` を使います。SDK は `onProgress` を受け付けなくなりました。進捗を表示するには [`agent.stream()` のイベントを順に処理](agent.md#track-the-agent-loop)し、同じターンの結果は `streamed.result` を await して取得します。

[HTTP イベントストリーム](../reference/http.md#streaming)では、各 `progress` イベントの JSON オブジェクトから `stage` と任意の `description` を読み取ります。すべてのサーバーの更新が済むまでは、ステージ名だけの文字列にも対応してください。新しい `tool` と `preview` はツールの選択と提案の準備を示します。最終回答だけを表示するクライアントは `text` と `reset` を無視できます。

`agent.restore()` の履歴を表示するには、各メッセージの `role` と `content` を直接読み取ります。ほかのフィールドには任意の JSON 値が入る場合も、フィールド自体がない場合もあります。`Record<string, string>[]` を想定しているコードでは `history.map(({ role, content }) => ({ role, content }))` を使います。テストデータのメッセージ型には `Restored['history'][number]` を使ってください。

ストリーミング非対応のモデルは `doGenerate` だけを実装してください。`doStream` が例外を送出すると、SDK はリクエストを再送せずにターンを終了します。

質問と回答の合計が履歴の上限を超えても、`restore()` は直近の完了済みの回答を `output` に返すようになりました。構造化された回答を保存するとき、SDK は内部のスレッド状態に形式を記録します。保存を始める前に、そのストレージを読み取るすべての SDK を更新してください。旧 SDK ではこのようなスレッドを読み込めない場合があります。

## 0.6.x からの移行

### スレッド ID で会話を続ける

アプリが `agent.run()` に渡していた質問と回答の組を削除します。SDK は保存済みのスレッドからだけ会話履歴を読み取るようになりました。

- [会話を続ける](agent.md#run-the-agent)には最初のターンから `storage` を渡します。追加の質問ごとに返された `threadId` と同じストレージを渡します。
- 画面で選択した人数などの[一時的な情報](agent.md#give-the-model-information-from-your-app)は必要なターンで `ephemeral` に渡します。

SDK は他のチャットサービスの会話記録を取り込みません。過去のメッセージはアプリに保持し、新たなやり取りは新しいスレッドで始めます。

### 新旧のスナップショットを分ける

現在の SDK は要約がないものも含めて 0.6.x のスナップショットを読み込めません。更新前の提案を新環境で作り直すと、同じ予約を二重に変更するおそれがあります。以前の SDK と元のストレージを使って元の操作を確認します。

### 独自のストレージを更新する

[`ThreadStorage` インターフェイス](../reference/typescript-storage.md#load-and-save)には非同期メソッド `load` と `save` が用意されました。組み込みアダプターはどちらも実装済みです。

| 0.6.1 での動作 | 変更点 |
| --- | --- |
| `withLock` | SDK はこのメソッドを呼び出さなくなりました。同時更新は `save` で処理します。 |
| `load(key)` は既存のスレッドを文字列で返していた | `load(id)` は `Thread` を返し、存在しなければ `undefined` を返します。 |
| `save(key, data)` は文字列を置き換えていた | `save(id, thread, added)` はバージョンの確認と次のバージョンのコミットをアトミックに行います。 |
| SDK が既定でキーに接頭辞を付けていた | 独自のストレージには元のスレッド ID が渡ります。アダプターでアクセスを認可済みユーザーとリソースに限定します。 |

0.6.0 では SDK が同じ文字列ベースのアダプターに ID をそのまま渡していました。

バージョンが 0 の場合はスレッドが存在しないときだけ作成します。それ以外はバージョンの一致を必須とします。成功時は `version + 1` をコミットして `true` を返します。競合の場合のみ `false` を返し、ストレージ障害時は例外をスローします。

### 復元結果を確認する

予約画面を開き直し、最後の回答が 1 回だけ表示されることを確認します。復元した最新の回答がすでに履歴の最後のメッセージになっている場合があります。

| 復元方法 | 表示内容 |
| --- | --- |
| `agent.restore()` | `history` を使って会話を表示します。現在の結果がない場合は `status` が `null` になります。 |
| 操作の `restore()` メソッド | 有効なスレッドに現在の操作がない場合は `null` が返ります。 |
| [HTTP による復元](../reference/http.md#requests) | JSON と SSE はどちらも履歴を含みます。アクセス権を確認し、履歴がキャッシュやログのどこに残るか見直してください。 |

[長い会話](../reference/context.md#long-conversations)では履歴圧縮のためにモデルの追加呼び出しが必要になる場合があります。

## 0.5.0 からの移行

### ターンが停止した場合の処理

| インターフェース | 停止時の対処 |
| --- | --- |
| TypeScript | [`AgentError`](../reference/errors.md#when-a-turn-stops) を捕捉し、`reason` と `limitReason` を確認する |
| HTTP JSON | `error` を読み取る。`failed` や本文のない 500 応答は想定しない |
| SSE | `error` イベントから理由を読み取る |

[HTTP ステータスコード](../reference/http.md#http-status-codes)は `max_steps` と `limit` で 429 から 422 に変わりました。この場合のバックオフを伴う自動再試行は削除してください。`max_steps` なら質問の範囲を絞ります。`limit` なら `limitReason` の有無を確認し、入力サイズやトークン予算を見直します。

### アクション ID と一緒に判断を送る

ユーザーに表示した提案の ID とそのユーザーの判断は別々のフィールドで送ります。料金変更で新しい提案が生じたら表示し、その ID に対して改めて判断を求めます。

| 判断時 | 以前の形式 | 現在の形式 |
| --- | --- | --- |
| 承認 | `{ approve: id }` | `{ actionId: id, action: 'approve' }` |
| 拒否 | `{ reject: id }` | `{ actionId: id, action: 'reject' }` |

`agent.run()` または操作関数を呼ぶ場合、`context` と `storage` を同じオブジェクトに含めます。ストレージのスコープはユーザーと予約に合わせます。

### HTTP クライアントとサーバーを同時に更新する

[HTTP エンドポイント](../examples/http.md)の両側を 1 回のデプロイで更新します。本文に `actionId` と `action` を含めて送ります。旧形式の判断には HTTP 400 が返ります。MCP ホストのコールバックは引き続き真偽値を返します。

## 0.4.0 からの移行

### スレッドのメソッドをエージェントの呼び出しに置き換える

`agent.thread()` を[エージェントの呼び出し](agent.md#run-the-agent)に置き換えます。エージェント作成時の `storage` は削除し、`handle` を含む各呼び出しで認証済みユーザーとリソースに範囲を限定したストレージを渡します。単発の照会で `storage` を省略できるのはアクションの登録がない場合だけです。アクションがあれば照会を含む全呼び出しでストレージが必要です。メモリ上で会話を続ける場合もストレージを渡して返された `threadId` を保持します。

| v0.4.0 | 現行 SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

MCP を使う場合は `@agent-inside/core` と `@agent-inside/mcp` を同時に更新します。

- `invoke()` を[ツールの直接呼び出し](README.md#1-call-the-tool-directly)に置き換えます。
- `allowed()` で表示を制御していた箇所では、`enabled` に渡す判定関数を再利用します。ツールを実行せずに表示内容を決められます。
- `run()`、`handle()`、`restore()` メソッドは未知のプロパティがあると例外をスローします。`token_budget` を `tokenBudget` に、`approvalTimeout` を `approvalTimeoutMs` に置き換えます。

### 保存済み ID と HTTP リクエストを確認する

続く質問には SDK が生成した UUID を使います。独自のスレッド ID は引き継げません。スレッド ID なしで会話を開始し、返された UUID とアプリの ID の対応を記録します。古い ID にひも付いた処理記録は旧環境で取得してください。

アクション ID は不透明な文字列として扱います。現在の長さは 76 文字です。冪等性キーと処理記録 ID にはテキスト型の列を使い、連携先の長さ制限も確認します。承認のタイムアウトを変更する前に、スレッドを再開できる全ワーカーを更新します。古いランタイムは有効期間のフィールドを拒否する場合があります。

[HTTP](../examples/http.md) では判断の 3 フィールドを `actionId` と `action` に置き換えます。`status` と `output` を読み、SSE の `error` イベントを処理します。ターンのログフィルターでは `resume` を `approve` と `reject` に置き換えます。

## アプリを更新する

古い API を使う箇所を一つずつ確認します。

### 結果と失敗を処理する

`finishReason` と `actionStatus` を [`result.status`](../reference/typescript-agent.md#async-agentrun) に置き換えます。回答は `completed`、書き込み完了は `executed`、提案の拒否は `rejected` です。テキスト、型付き回答、公開用の確認メッセージは `output` から読み取ります。

トークン数は[ターンのログ](../reference/logging.md)で確認します。`outcome_unknown` は結果として扱い、書き込みを再試行する前に元のサービスを確認します。

### アクションを直接呼び出す

エージェントにはモデルが必須になりました。名前で操作を選ぶフォームの提案は、[フォームからの直接呼び出し](approval.md#request-approval-in-a-form)に置き換えます。MCP の承認コールバックは承認待ちの結果と信頼できるコンテキストを直接受け取ります。呼び出し元にスコープを限定したストレージファクトリーを渡してください。

関数呼び出し、フォーム、MCP はそれぞれ固定のツール ID で単一のアクションを保存します。[新しい MCP の提案をアクションから復元する](../examples/typescript-mcp.md#recover-a-missed-response)にはサーバーバージョンを渡します。

### 見積もりと承認を分ける

`previewInChat` を `preview` に置き換えます。料金の質問には同じ計算処理を使って公開フィールドだけを返す照会を登録します。アクセス権は個別に確認し、MCP クライアントが必要とする場合だけ MCP に登録します。

見積もりは通常の照会として扱います。変更を保存済みと表示するのは、サービスが処理記録を返した場合だけです。

保存済みスレッドで許可されたツール名を確認します。一覧を維持するには同じ権限で照会を `preview_<name>` として登録します。操作の意味が同じならツール ID と契約バージョンを維持します。

### 承認待ちの提案を読み取る

初回の依頼時も条件変更時も `result.status === 'pending'` を確認します。終了理由 `interrupted` と `result.interrupt`、`result.preview` は削除されました。結果から直接 `toolId`、`summary`、`changes`、`warnings`、`expiresAt` を読み取り、[提案を表示して判断を求めます](approval.md#request-approval-in-chat)。

[JSON と SSE クライアント](../reference/http.md#pending-approval)とログフィルターを `pending` に対応させます。HTTP の最上位フィールドは camelCase です。

### アプリでエラーを処理する

ツール定義とログフィルターから `reconcile` を削除します。照会、プレビュー、承認確認、書き込みの例外はアクションや `agent.run()` の呼び出し箇所で捕捉します。承認前にスレッド ID と `actionId` を保存します。

互換性のあるスナップショットでは元のツール登録でチャットの処理記録を復元します。書き込みの実行権を取得した記録しかない場合、`restore()` はサービスに問い合わせずに `outcome_unknown` を返します。次の変更を提案する前に[元の操作を確認](../reference/errors.md#when-the-outcome-is-unknown)してください。SDK は書き込みを再試行しません。

### 直接呼び出しのプレビューを移行する

アクションは既定で承認を求めます。範囲を限定した `storage` を関数やエージェントに渡します。`preview: false` を設定できるのは、アプリが即時実行を許可した場合の信頼できるホストコードだけです。関数を即時実行すると結果は検証後に返され、スレッドに保存されません。

未使用のハッシュを破棄します。[関数を呼び出して](approval.md#test-what-happens-when-the-price-changes)新しい提案を表示します。表示した `actionId` を同じ経路で送ります。条件が変わったら改めて判断を求めます。

## 0.3.0 以降の変更点

### デプロイをまたいでアクションを識別する

`preview` を使う全アクションに固定の `id` を設定します。例は `id: 'booking.update'` です。照会では省略できます。ID はエージェントまたは MCP サーバー内で一意にします。既存のツール名は維持してください。

保存済みの提案または実行権を取得済みの書き込みに元のツール ID がない場合、現在の SDK は例外をスローし、ロガーが設定されていれば `thread_conflict` を記録します。

### 入力の検証を確認する

エージェントと MCP の操作でスキーマ変換を確認します。以前はクラスのインスタンスを返していた場合も、通常の JSON データを返します。

## 0.2 から 0.3 への移行

ここでは 0.3 で導入された変更から順に、0.2 のコードを現在の SDK に移行する方法を説明します。[その他の変更一覧](#other-changes)には 0.3 リリース時点の動作が記載されています。

### アプリを更新する

[コア SDK](README.md) と利用中の [MCP および認証パッケージ](../examples/typescript-mcp.md)を同時に更新します。公開済みの SDK には Rust ランタイムが含まれています。

照会から `kind: ToolKind.Read` を削除し、公開する結果に `outputSchema` を指定します。ツールマップの型を TypeScript に推論させ、操作の引数とストレージの要件を検査できるようにします。NestJS では既存の認証済みルートに [HTTP ハンドラー](../examples/http.md)をマウントします。

MCP では `enabled` を明示的に設定し、業務サービスで権限を再確認します。発行者を切り替える前に古いトークンエンドポイントを廃止し、不要な認可とトークンを失効させます。新しいリソースには改めて認可を求めてください。

### モデルのルーティングを移行する

バージョン 0.3 では自動ルーティングが削除されました。現行 SDK では [3 つのモデル](agent.md#route-questions-by-difficulty)を `model` に渡すと質問ごとに振り分けられます。
分類専用のモデルを使うには `router` を指定します。

### Chat Completions エンドポイントを引き続き使う

URL、API キー、モデル ID を再利用します。会話を始める前に接続設定を更新します。

`openAICompatible`（`@agent-inside/core/provider` が提供）を置き換えます。`createOpenAI` を `@ai-sdk/openai` からインポートし、`createOpenAI({ baseURL, apiKey }).chat(id)` を[モデル](agent.md#choose-a-model-for-the-task)として渡します。

### 承認が必要な書き込みを移行する

`tools` に照会と変更をまとめて登録します。エージェントの各アクションにはプレビューが必要です。エージェントに契約の `version` を設定し、呼び出しごとに永続ストレージ `storage` を渡します。明示的に[ユーザーの承認](approval.md)を得ます。

`kind: ToolKind.Action` と `approval` を削除します。`result.status === 'pending'` の場合は判断に `result.actionId` を使います。実行時には `idempotencyKey` を `actionId` に、コミット時には `expectedVersion` を `revision` に置き換えます。

[スレッドを開き直して](approval.md#recover-when-no-response-arrives-after-approval)変更を確認または復旧します。0.2 の判断を 0.3 のアクションに適用してはいけません。

### その他の変更

| 以前の動作 | 0.3 の動作 |
| --- | --- |
| チャットと再開で HTTP ハンドラーが別々 | [1 つの認証済みエンドポイント](../examples/http.md)で質問、判断、復旧を扱います。 |
| 個別の認証や個人トークンの保存 | トークンを別途管理せず、ホストで検証した本人情報や既存の OAuth 発行者を再利用します。 |
| 型付き回答と添付ファイル | ターンごとに[ファイルと出力スキーマ](agent.md#attach-images-and-pdfs)を渡し、アプリでアップロード制限を適用します。 |
| 長い会話 | [スレッド](storage.md#choose-a-storage-format)に直近のやり取りを一定量だけ保持します。自動要約はありません。 |
| 結果の自動ページ分割 | 業務サービスから 1 ページずつ返し、ツールにカーソルを宣言します。 |
| 専用のトレーシングパッケージ | 進捗イベントと報告されたトークン数を使います。エクスポーターは同梱されていません。 |
| フレームワークとデプロイの例 | [サーバーレスの NestJS](../../examples/typescript/serverless-nestjs/) と、[テスト](../../test)および [Playground](../../playground) にある実行可能なサービス、HTTP、SQL、MCP の例を参照してください。 |

以前の連携は [0.2.0 のソースコード](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0)を参照してください。

## 移行結果を検証する

本番トラフィックの切り替え前にテスト用の予約で以下を試します。

1. [空席を確認します](tools.md#1-test-without-a-model)。4 人なら 19:00 と 20:00、6 人なら 20:00 のみが返ることを確認します。
2. [会話を開き直します](agent.md#retrieve-a-conversation)。同じユーザーには質問と回答が順に表示され、別のユーザーにはアクセスできないことを確認します。
3. [承認前に料金を変えます](approval.md#ask-again-when-the-price-changes)。200 ドルの提案を承認しても予約は変わらず、新しい 220 ドルの提案を承認したときだけ 1 回更新されることを確認します。
4. [変更のコミット後に応答を受け取れない状況を再現します](approval.md#recover-when-no-response-arrives-after-approval)。変更を再送せずに元の処理結果を確認します。
