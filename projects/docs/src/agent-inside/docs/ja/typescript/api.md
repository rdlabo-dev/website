---
title: "Agent API"
sourceRevision: e46eb16730b685b51cae8e71a15206bce69f959956adf68c6a3089ef5f6910a7
---

実行例は[最初の会話](README.md#ask-about-a-table)、シグネチャとパラメーターは [Core リファレンス](reference/core/@agent-inside.core.md)、公開インポートの一覧は [API 索引](reference.md)をご覧ください。ここではツールの登録、ターンの実行、結果の読み取り方を確認できます。

## 一度だけ登録する

[Chat Completions](providers/chat-completions.md)、独自の通信方式、Workers AI などに直接接続するには `@agent-inside/core` から `createAgent` をインポートします。ルートは `AgentOptions` 型と `Provider` 型もエクスポートします。単一の [AI SDK モデル](providers/README.md#ai-sdk)にはルートのファクトリーをそのまま使い、`model: aiSdk(languageModel)` を渡します。ホスト型ツールや階層別ルーティングには `model: aiSdk(provider, models)` を渡します。プリセットには既定の階層が含まれます。

依存性注入には `@agent-inside/core` の `type InventoryAgent = AgentOf<typeof options>` を使います。`satisfies` を使うと、ツール名や実行フラグの型を広げずに設定リテラルを検査できます。

`AgentInput` はテキストまたは[順序付きのコンテンツパーツ](client-input.md)を受け取ります。呼び出すたびに実行が開始されます。スレッドによって各実行が 1 人の所有者と 1 件の会話に紐付きます。`RunResult` は実行結果を報告します。

実行は 1 回の呼び出しです。ターンは会話履歴にまとめて保存される質問と回答です。`StreamedRun` は `RunEvent` の値を公開します。最後の `event.result` を読むか、`stream.result` を await します。サーバー側の `AgentEvent` オブザーバーは状態と使用量の情報だけを受け取ります。画面では `handle` の第 2 引数に非公開サービスを渡します。

サービスはツールが使う場所で宣言します。例えばハンドラーに `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)` と型を付けます。エージェントはレジストリから必要なコンテキストとツール名を推論します。サービスは実行時に渡します。[型付きの承認例](invocation.mts)をご覧ください。

どちらのメソッドも第 1 引数に認証済みの [Fetch Request](http.md) を受け取れます。[独自のリクエスト本文](screen.md)はアプリで検証します。通常のテキストエージェントなら `turn.toResponse()` を直接返せます。完了した[構造化結果](invocation.md#get-a-typed-result)にはシリアライザーが必要です。

### モデルによるレビュー

Core は提案された操作、回答、会話の要約をレビューします。予約の確定はアプリの実行記録で確認してください。認可、必要な人間の承認、スキーマ検証、予算制限はそれぞれ独立して適用されます。

## エージェントを作成する

[直接接続](providers/README.md)には `createAgent({ model, tools })` を使います。各操作名を[ツール](conversations.md#actions-and-existing-tools)に対応付けます。エージェントは一度だけ作成し、実行ごとに現在の呼び出し元を紐付けます。

| メソッド | 戻り値 | 用途 |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | チャットを開始するか、保存済みの ID を渡す |
| `agent.runStreamed(message, options?)` | `StreamedRun` | 進捗をリアルタイムで観測し、最終結果を待つ |
| `agent.startThread({ scope }?)` | `Thread` | 新しい `id` を持つハンドルを保持する |
| `agent.resumeThread(id, { scope }?)` | `Thread` | 保存済み ID を紐付け、次の実行で所有権を確認する |
| `thread.run(message, options?)` | `Promise<RunResult>` | ハンドルの所有者と ID を使って続行する |
| `thread.runStreamed(message, options?)` | `StreamedRun` | 進捗イベントを受け取りながら続行する |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | バージョン付きの移植可能なアクションで[保存済みのアクションを承認または拒否](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | チェックポイントが有効な場合。[保存済みの実行を復旧する](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | チェックポイントが有効な場合。破棄できる読み取りチェックポイントを破棄します。 |

`storage.conversations` を設定した場合、スレッドの開始・再開時またはエージェントの直接実行ごとにサーバーで決定した `scope` を渡します。スレッド ID で会話を選択し、スコープで利用できる人を識別します。

`satisfies AgentOptions` でツール名を保持します。`agent.threads({ conversations })` で永続履歴を紐付けます。ストアが必要なすべてのリクエストに、返されたハンドルを使います。

## 認証付きエージェント

アプリが呼び出し元を認証します。サーバーで[信頼できるコンテキストとスコープ](http.md#per-user-tool-permissions)を渡します。各ツールは `enabled` 述語で利用可否を判断します。

別の MCP サービスでは `@agent-inside/mcp` の `AuthenticatedMcpServerOptions<typeof tools>` を使えます。その認証処理では Bearer 認証情報を検証する必要があります。アプリ内のセッションポリシーだけでは検証できません。

## 実行オプション

実行、ストリーミング、復旧、続行時には `ephemeral: { screen: 'inventory' }` で最大 16 KiB の JSON データを渡せます。このデータは生成とそのレビューにだけ渡ります。呼び出しごとに渡し直してください。履歴、要約、チェックポイント、イベントに直接保存されませんが、モデルが保存対象の回答やツール引数に転記する可能性があります。機密情報は非公開の `context` に保持します。

承認の再開やチェックポイントからの復旧には同じ予算アカウントを使います。読み取りの復旧では新たなモデル呼び出しの使用量が計測されます。

空でない文字列を 1 つ送ります。履歴はランタイムが復元します。TypeScript は登録済みツールからツール名と必要なサービスコンテキストを推論します。スレッドハンドルに渡せるのは所有者スコープだけです。アクセス情報、サービス、キャンセル情報は毎回の実行時に渡します。これらをコンストラクターに渡したりハンドルに予算を設定したりすると、モデルやツールの呼び出し前に例外が発生します。

| オプション | 既定値 | 意味 |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | 新しい UUID | エージェントのみ。完了したターンの ID をチャットごとに保存します。 |
| `scope` | ローカルの永続化しないチャットでは任意 | 会話ストアを設定した場合と永続実行では必須。`[tenantId, userId]` など信頼できる ID を使います。 |
| `context` | サービスなし | 非公開オブジェクト、または現在のコンテキストか null を返す関数。コンテキストが必須の型を持つツールでは必須です。 |
| `budget` | なし | 実行ごとのトークン枠を渡します。残高の共有には `{ limitTokens, usedTokens, accountId }` を使います。 |
| `limits` | ランタイムの既定値 | 今回の呼び出しに限り[ステップ数、トークン、再試行、出力、タイムアウトを制限](invocation.md)します。 |
| `output` | テキスト | [型付きの結果](invocation.md#get-a-typed-result)を取得するには、JSON Schema 入力コンバーターを備えた Standard Schema を指定します。 |
| `instructions` | なし | この呼び出しに使う信頼できる指示。 |
| `onEvent` | なし | この呼び出しのイベントを監視します。 |
| `signal` | キャンセルなし | リクエストまたは中止コントローラーの `AbortSignal` を渡します。 |

[予算](usage.md)には `maxTurnTokens`、トランザクション対応の `store`、[`holdTtlMs`](usage.md#abandoned-reservations)、または `limitTokens` の代わりに `monthlyTokens` も指定できます。アカウント ID がない場合、実行ごとの枠は所有者スコープに従います。残高を共有するには同じ空でない `accountId` を使います。会話 ID を変更してもアカウントはリセットされません。

ユーザーの JSON をそのまま実行オプションに展開しないでください。サーバーで権限を決定し、各ツール内でアクセスを制御します。[権限の変更](http.md#per-user-tool-permissions)を参照してください。

### 会話履歴を使わずに実行する

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

チャットを開始するには `threadId` を省略します。続行するには既存の ID を渡します。スレッドを使わずに 1 回だけリクエストするには `null` を渡します。エージェントは会話のロック、読み取り、書き込みを省略します。権限、所有者の要件、制限、使用量の計上規則は同じです。結果には `threadId: null` が含まれ、応答では `X-Thread-Id` が省略されます。割り込みや実行チェックポイントにはスレッドが必要です。保存済みのスレッドハンドルは常に自身の識別情報を保持します。

## RunResult

`turn.finishReason` で `RunResult` の型を絞り込みます。成功時は `turn.text` から回答を取得します。アプリ独自の最終オブジェクトは[構造化された応答](structured.md)を参照してください。

| フィールド | 契約 |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text` | 採用された回答または英語のエラーメッセージ |
| `runId` | サーバー側の実行 ID。[チェックポイントからの復旧](execution.md)に使用します。 |
| `output` | [型付きの実行](invocation.md#get-a-typed-result)の完了時だけ取得できる検証済みの結果 |
| `threadId` | この実行で試行した ID。初回のターンが失敗すると会話は保存されません。 |
| `usage` | 今回の `totalTokens` と米ドル建ての `cost`（各値は個別に null を許容）、および推論ごとの `calls` |
| `budget` | 精算後の `limitTokens`、`usedTokens`、`remainingTokens`（任意） |
| `trace` | サーバー側の振り分けの判断、呼び出し、レビュー、ツールの動作 |
| `errorCode` | ターン失敗時の機械可読コード。[アプリで翻訳する](http.md#translate-assistant-errors). |
| `toResponse()` | [クライアント向けフィールド](http.md#share-one-agent)または HTTP エラーを含む Fetch Response |

`turn.usage.inputTokens` と `turn.usage.outputTokens` は別々に確認します。どの呼び出しでも、計測値が欠けた側の合計は `null` になります。報告された合計を請求額の全体とみなす前に、各呼び出しの `usageStatus` を確認してください。

## 完了と復旧

| FinishReason | 値 | 対応 |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| Completed | `completed` | 回答を表示し、ID を保持する |
| Interrupted | `interrupted` | `turn.interrupt.summary` を表示し、スレッド ID を保持して、明示的な判断を求めます。 |
| MaxSteps | `max_steps` | 追加情報を求めるか、ステップ数の上限を見直す |
| BudgetExceeded | `budget_exceeded` | 再試行前に残高を確認する |
| Cancelled | `cancelled` | 進捗の表示を停止し、完了済みの作業分を計上する |
| Error | `error` | `errorCode` を確認してください。例：`thread_not_found`、`unavailable`、`internal_error` など |

完了した実行と中断された実行は状態を永続化します。書き込みには冪等性キーを使い、[結果が不明な操作を照合します](confirmation.md#reconcile-an-uncertain-write)。予約を拒否された場合は残高情報がないことがあります。精算に失敗した場合、観測した使用量は残りますが、残高を確定できません。ストアと照合してください。

無効な設定、不正な形式の ID、未知のツール名、不正な形式の予約許可では例外が発生する場合があります。これらの連携エラーは RunResult での失敗とは別に処理します。形式が正しい ID でも、スコープが異なれば `thread_not_found` が返ります。そのリクエストをスコープなしの ID で再試行してはいけません。

## ストリーミング

呼び出し元を認証してリクエストサイズを制限してから、受信した POST をそのままエージェントに渡します。ルートからの応答方法を選んでください。

```ts
// JSON
return (await agent.run(request)).toResponse();
```

```ts
// Server-Sent Events
return agent.runStreamed(request).toResponse();
```

クライアントではエージェントの処理中に進捗を表示します。設定した確認が済んでから最終回答が届きます。ストリームに下書きやトークンの差分は含まれません。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/api/chat' });
const result = await client.send(message, { onProgress: setProgress });
```

認可、セッションの保存、移行については [HTTP](http.md) を参照してください。構造化出力では、完了済みターンと同じ明示的な `serialize` 関数を `toResponse({ serialize })` に渡します。

### サーバーでイベントを監視する

配信方法のカスタマイズや[処理の方向修正とキャンセル](execution.md)には `events` を使います。実行ごとに `events` または `toResponse()` のどちらか一方を使用します。どちらの場合も 2 回目の実行を開始せずに `result` を利用できます。

```js
const { events, result } = agent.runStreamed(message, options);
for await (const event of events) {
  if (event.type === 'stage.started') console.log(event.stage);
}
const turn = await result;
```

各イベントには試行 ID（`runId`）、1 から始まる `sequence`、ミリ秒単位の Unix 時刻（`timestamp`）が付きます。試行内での順序は連番で確認します。ストリームでも番号は維持されるため、欠番はサーバー専用イベントを示す場合があります。復旧すると新しい試行が始まります。同じチェックポイント付き実行の試行をまたいで料金をまとめるには `usage.recorded.entry.runId` を使い、`entry.id` で重複を除きます。オブザーバーが失敗した場合も、ストリームが読まれなかった場合も内部台帳で集計します。

無効なメッセージや形式が不正なスレッド ID は、実行前にエラーの RunResult を返します。この場合、イテレーターは `run.completed` だけを返し、サーバーオブザーバーにはイベントが届きません。形式が正しく未登録の ID はストアを検索するため実行に入り、開始・終了の両イベントを発行します。どちらもモデルは呼び出しません。

実行は直ちに始まります。`events` の読み取りは任意です。有効な実行では `run.started`、進捗、最後に `result` と同じ RunResult を含む `run.completed` が発行されます。完了時も終了理由を確認してください。実行が拒否された場合、イテレーターと結果の両方で失敗が報告されます。キャンセルにはシグナルを渡します。最後のイベントにはサーバーの診断情報が含まれるため、そのままブラウザーに転送しないでください。

## 実行状況の監視

`onEvent(event)` を `run`、`runStreamed`、`handle` に渡します。同じエントリーポイントから読み取り専用の判別可能なユニオン型 `AgentEvent` をインポートします。受理した実行ごとにランダムな `runId` が付きます。共有エージェントの並行実行ではイベントが入り交じることがあります。`(runId, stepId)` の組で進捗と `turn.trace` を対応付けます。ID は診断専用で、認証には使えません。

| イベント | 意味 |
| --- | --- |
| `run.started` | 処理を開始しました。HTTP の解析と設定確認は実行の外で行われます。 |
| `route.selected` | 難易度の下限と選択されたモデル階層。 |
| `stage.started` / `stage.completed` | 分類、生成、レビュー、圧縮のいずれか 1 回の試行。完了時には状態、報告されたトークン数、判明していればモデルも含まれます。 |
| `review.completed` | レビューでは `targetStepId` を使って判定を生成結果や要約に関連付けます。却下された生成でもトークンを消費します。 |
| `tool.started` / `tool.completed` | 検証とレビュー後のローカル呼び出し。組み込みの応答ツールも含みます。終了時には completed、proposed、confirmation_required、rejected、failed、cancelled を区別します。 |
| `usage.recorded` | サーバーのみ。モデルの呼び出しまたはツール実行の試行ごとに 1 件の変更不能な使用量記録。 |
| `run.completed` | 失敗やキャンセルも含め、精算と必要な履歴書き込みを終えた後に 1 件の最終ステータス。totalTokens と、利用できれば固定の errorCode を含みます。 |

`startedAt` はミリ秒単位の Unix 時刻です。`durationMs` は経過時間を測定します。入れ子の処理は `parentStepId` で親ツールを参照できます。ローカルの Action を調べるには `tool.completed.status` を使います。[確認と再開](confirmation.md)を参照してください。

オブザーバーが受け取るのはメタデータだけです。モデル名やツール名に個人情報を含めないでください。引数、プロンプト本文、出力、スレッド ID、スコープ、例外の詳細はオブザーバーのイベントに含まれません。進捗イベントは `runStreamed()` と一致します。信頼済みストリームは、さらに開始時にスレッド ID、成功時や失敗が結果として返ったときに RunResult を渡します。HTTP SSE は独自の通信形式を維持します。ヘッダーの受信だけで完了とは判断できません。

コールバックはイベント順に同期実行されます。戻り値の Promise は待機しません。失敗は他の処理に影響しません。コールバックは短時間で終わるようにし、必要なら業務トランザクション内で永続的な監査ログを記録します。認可はポリシーとツールで行います。使用量の計上には `turn.usage` を使います。使用量が報告されずに失敗した段階では観測トークン数が 0 の場合があります。

### サーバーでターンの情報を報告する

`@agent-inside/core` の `summarizeRun(turn, imageUsage)` は、`completedTools`（トレース順に並んだ重複のない名前）、`model`（最後の生成または null）、`inputTokens`、`outputTokens` を返します。任意の追加呼び出しでは両方の数値を指定します。不明な数値には null、省略した呼び出しには undefined を渡します。不明な数値がある場合、該当する合計だけが null になります。この報告によって `turn.usage`、費用、予算の精算が変更されることはありません。ツール名はサーバー側だけに留めてください。

## 処理の境界を選ぶ

| エントリーポイント | ツールの登録 | 受付条件 |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent` | どのモデルアダプターでもルートの `tool` ビルダーを使います。 | `budget: { limitTokens }` または [プロバイダー固有の予約](providers/README.md) |
| [`run(request)` と `runStreamed(request)`](http.md) | JSON または SSE を提供 | 先に認証とリクエストサイズの制限を行う |
| [`run(message, { output })`](structured.md) | 同じツールで型付き応答を返す | 独自のリクエストはアプリで検証 |

## TypeScript のセットアップ

ルートのエントリーポイントでは Core だけで直接接続のプロバイダーを使えます。SDK モデルをラップするには、`@agent-inside/core/ai-sdk` から `aiSdk` をインポートします。Node の HTTP 型と Buffer 型に合わせて、対応する `@types/node` を開発依存関係に含めてください。最初の会話の例は TypeScript 5.9、`strict`、`NodeNext` で検査しています。

さらに `exactOptionalPropertyTypes` を有効にすると、AI SDK 6.0.220 の宣言ファイルでジェネリックツールの型エラーが報告されます。プロジェクトで許容できるなら `skipLibCheck` で宣言の検査を省略しつつ、アプリの型検査を維持できます。直接接続の `/structured` エントリーポイントは AI SDK に依存せず、厳密なオプションプロパティと宣言全体の検査を有効にしてテストしています。

[ソースマップ](../../sdk/typescript/core/src/README.md)では、公開 API と振り分け、実行、コンテキスト、プロバイダーの各モジュールの対応を確認できます。

ローカルビルドを別のアプリで試すには[Core ワークスペースをパッケージ化](../../CONTRIBUTING.md#try-the-package-in-another-project)してください。

## 公開 API の範囲

エージェント、ツール、権限、HTTP リクエストの解析、エラーにはまず `@agent-inside/core` を使います。ブラウザーからのリクエストには `/client`、モデルへの接続には `/provider`、アプリのストアの確認には `/testing` を使います。

| タスク | インポート元 |
| --- | --- |
| ツールマップを紐付ける、またはプレビューを生成 | `/tools` |
| 型付きのアプリデータを返す | [`/structured`](structured.md) |
| 会話記録の保存やチェックポイントの検証 | [`/context`, `/context/schema`](context.md) |
| `scopeGrant` で検証済みの権限スナップショットを確認 | `@agent-inside/core` |
| 特定のモデルの SDK に接続 | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## 1.0 より前の互換性

[コンテキストガイド](context.md)に、公開されている会話記録、返信、ストレージのヘルパーをまとめています。`/context/schema` の `screenStep` と `memorySchemas` は実験的です。内部ファイルはパッケージのエクスポートから除外されます。`turn.trace` の詳細なルーティング判定と月次台帳の構造も実験的です。ライフサイクル通知には `onEvent` を使います。バージョン付きのスレッド形式には別の[ストレージ仕様](execution.md)があります。

[API のレポート](../../test/api/)にすべてのエントリーポイントの状態を掲載しています。

## パッケージを選ぶ

まず `@agent-inside/core` を使います。拡張機能はすべて Core と完全に同じバージョンをインストールしてください。

| 連携先 | Core に追加するもの | 追加の依存関係 |
| --- | --- | --- |
| HTTP 経由の MCP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| 個人トークンまたは OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | Workers OAuth 用の `@cloudflare/workers-oauth-provider@^1.4.2` |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |

Chat Completions に直接接続する場合は Core だけで十分です。追加の依存関係は、使用するインポートごとに確認してください。

| Core のインポート | Core と一緒にインストール |
| --- | --- |
| ルート、`/client`、`/provider`、`/testing`、`/context`、`/structured` | なし |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191` と `zod@^4.5.4` |
| `/openrouter` | AI SDK 6、Zod 4、[OpenRouter のピア依存関係](providers/openrouter.md) |

ルートの API にあるツールスキーマは Standard Schema と Standard JSON Schema を使います。ツールが Zod を使う場合は Zod 4 をインストールしてください。
