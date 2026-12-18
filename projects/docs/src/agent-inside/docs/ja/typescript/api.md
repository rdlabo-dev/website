---
title: "Agent API"
sourceRevision: c6eacd96d1993a28faf814b1bd86f1a0e89b4380966a3e76c6f849caed935f97
---

実行例は[最初の会話](README.md#ask-about-a-table)をご覧ください。ここでは、ツールの登録、ターンの実行、結果の読み取りに使う API を紹介します。

## 一度だけ登録する

[Chat Completions](providers/chat-completions.md)、独自の通信方式、Workers AI などの直接接続には、`@agent-inside/core` から `createAgent` をインポートします。ルートでは `AgentOptions`、`AuthenticatedAgentOptions`、`Provider` 型もエクスポートしています。[AI SDK モデル](providers/README.md#ai-sdk) が 1 つなら、ルートのファクトリーを使い、`model: aiSdk(languageModel)` を渡します。ホスト型ツールや階層別の振り分けには `model: aiSdk(provider, models)` を渡します。プリセットには既定の階層が含まれます。

`request` も `replies` も使わない会話の依存性注入には、`@agent-inside/core` の `type InventoryAgent = AgentOf<typeof options>` を使います。`satisfies` でツール名や実行フラグの型を広げずに設定リテラルを検査できます。カスタムリクエストや応答を制御する場合は、独自のファクトリーで `typeof agent` または `ReturnType<typeof buildAgent>` を使い、型を直接推論します。独自の応答フォーマッターを使う場合は、その結果型を `createAgent<Reply>` に渡します。

`AgentInput` はテキストまたは[順序付きのコンテンツパーツ](client-input.md)を受け取ります。呼び出すたびに実行が開始されます。スレッドによって各実行が 1 人の所有者と 1 件の会話に紐付きます。`RunResult` は実行結果を報告します。

実行とは、単発の呼び出しや委任された操作も含めた 1 回の呼び出しです。ターンとは、会話履歴にまとめて保存される質問と回答の組です。`StreamedRun` から `RunEvent` の値を取得できます。最後の `event.result` を読むか `stream.result` を await してください。サーバー側の `AgentEvent` オブザーバーが受け取るのは状態と使用量の計上情報だけです。画面ハンドラーは、現在の HTTP リクエストに限定した権限とサービスを含む別の `RequestContext` を受け取ります。

サービスはツールが使用する場所で宣言します。たとえば、ハンドラーに `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)` という型注釈を付けます。エージェントはレジストリから必要なコンテキストとツール名を推論します。サービスは実行時に渡すか、認可処理を通じて提供します。[型付きの承認例](invocation.mts)を参照してください。

どちらのメソッドも第 1 引数に認証済みの [Fetch Request](http.md) を受け取れます。[型付きの画面リクエスト](screen.md)の場合は `createAgent` に `request: { schema, prepare }` を渡します。これが検証、準備、応答の送信を担います。通常のテキストエージェントは `turn.toResponse()` を直接返せます。完了した[構造化された結果](invocation.md#get-a-typed-result)にはシリアライザーが必要です。

### モデルによるレビュー

すべての処理をレビューする場合は既定のままにします。読み取り中心の処理でモデルの呼び出し回数を減らすには、直接接続、AI SDK、構造化のいずれかのエージェントを作成する際に `review` を設定します。

```ts
const agent = createAgent({ model, tools, review: 'writes' });
```

| モード | レビュー対象 |
| --- | --- |
| `all`（既定） | 検索、操作、応答、会話の要約 |
| `writes` | 既知の検索と組み込みの応答を除く操作、および会話の要約 |
| `off` | 会話の要約を含め、すべて対象外 |

レビューを省略すると、不正確な回答が利用者に届くおそれがあります。応答が完了しただけでは予約が成功したとは判断できません。アプリの実行記録で確認してください。どのモードでも分類、制約、認可、必須の人による承認、スキーマ検証、予算制限は引き続き適用されます。

## エージェントを作成する

[直接接続](providers/README.md)にはまず `createAgent({ model, tools })` を使います。各操作名を[ツール](conversations.md#actions-and-existing-tools)に対応付けます。会話を永続化するには `storage` を追加します。エージェントは一度だけ作成し、実行ごとに現在の呼び出し元を紐付けます。

| メソッド | 戻り値 | 用途 |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | チャットを開始するか、保存済みの ID を渡す |
| `agent.runStreamed(message, options?)` | `StreamedRun` | 進捗をリアルタイムで観測し、最終結果を待つ |
| `agent.startThread({ scope }?)` | `Thread` | 新しい `id` を持つハンドルを保持する |
| `agent.resumeThread(id, { scope }?)` | `Thread` | 保存済み ID を紐付け、次の実行で所有権を確認する |
| `thread.run(message, options?)` | `Promise<RunResult>` | ハンドルの所有者と ID を使って続行する |
| `thread.runStreamed(message, options?)` | `StreamedRun` | 進捗イベントを受け取りながら続行する |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | 割り込みが有効な場合。[保存済みアクションを承認または却下する](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | チェックポイントが有効な場合。[保存済みの実行を復旧する](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | チェックポイントが有効な場合。破棄できる読み取りチェックポイントを破棄します。 |

`storage.conversations` を設定した場合や[手動のツールカタログ](tools.md#share-a-catalog-across-requests)を使う場合は、スレッドの開始・再開時またはエージェントの直接実行ごとに、サーバー側で決定した `scope` を渡してください。認証付きのエージェントでは、代わりに `principal` から所有者を決定します。スレッド ID は会話を選択します。スコープはその会話を使える人を識別します。

広い型の `AgentOptions` を転送するファクトリーではチェックポイントが有効な可能性があります。呼び出し側はスコープを渡し、テキストでやり取りする必要があります。具体的な設定で使える機能を正確に保持するには `satisfies AgentOptions` を使います。

## 認証付きエージェント

ツールが権限を宣言する場合は、エージェントに [認証](../../sdk/typescript/auth/README.md) を設定します。`createAuth` に権限カタログを渡すと、Agent と MCP はどちらも登録時に未知のツール権限を拒否します。ユーザーごとにカタログの一部だけを提供することもできます。エージェントの実行ごとに信頼できる認証主体を渡すか、`agent.startThread({ principal })` で一度だけ紐付けます。各ターンでポリシーが現在のサービス、スコープ、権限を提供します。呼び出し元はこれらを上書きできません。

依存性注入では、抽出した設定を `satisfies` で検証します。推論されたツールキーとサービス型を保持してください。

```ts
import { createAgent, type AuthenticatedAgentOptions, type AuthenticatedRunOptions } from '@agent-inside/core';
import type { Principal } from '@agent-inside/auth';

const options = { model, tools, auth } satisfies AuthenticatedAgentOptions<typeof tools, Principal>;
const agent = createAgent(options);
const request = { principal, threadId } satisfies AuthenticatedRunOptions<Principal>;
const turn = await agent.run(message, request);
```

別の MCP サービスでは `@agent-inside/mcp` の `AuthenticatedMcpServerOptions<typeof tools>` を使えます。その認証処理では Bearer 認証情報を検証する必要があります。アプリ内のセッションポリシーだけでは検証できません。

## 実行オプション

以下は認証ポリシーがないエージェントのオプションです。認証付きのエージェントには `principal` と、必要に応じて `threadId`、`budget`、`limits`、`output`、`signal` を渡します。紐付け済みの認証付きスレッドは、すでに自身の識別情報を保持しています。実行、ストリーミング、復旧、続行時には `ephemeral: { screen: 'inventory' }` で最大 16 KiB の JSON データを渡せます。このデータが渡るのは生成とそのレビューだけです。呼び出すたびに指定し直してください。履歴、要約、チェックポイント、イベントに直接保存されることはありません。ただしモデルが回答やツール引数にコピーし、保存される場合があります。秘密情報は非公開の `context` に保持してください。

認証付きの再開と復旧では `ephemeral`、`signal`、`limits`、さらにチェックポイントを使用する場合は `budget` を受け付けます。元の予算アカウントを渡してください。読み取りの復旧時には新たなモデル呼び出し分を計測します。

空でない文字列を 1 つ送信します。履歴はランタイムが復元します。TypeScript は登録されたツールからツール名と必要なサービスコンテキストを推論します。スレッドハンドルが受け付けるのは所有者のスコープだけです。権限、サービス、キャンセル情報は実行ごとに指定します。これらをコンストラクターに渡したりスレッドハンドルに予算を指定したりすると、モデルやツールを呼び出す前に例外が発生します。

| オプション | 既定値 | 意味 |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | 新しい UUID | エージェントのみ。完了したターンの ID をチャットごとに保存します。 |
| `scope` | 永続化しないローカルチャットでは省略可 | 会話ストアを設定した場合、手動カタログ、認証なしの永続実行では必須です。`[tenantId, userId]` などの信頼できる ID を使います。 |
| `context` | サービスなし | ツールハンドラーに渡す非公開オブジェクト。必須コンテキストを型で指定したツールでは必須です。 |
| `allowedTools` | すべてのツール | 登録済みの名前の明示的なリスト。すべてのアプリツールを拒否するには `[]` を渡します。明示的な `undefined` は無効です。 |
| `budget` | 起動時の予算。未設定ならアカウント制限なし | 起動時または実行ごとにトークンの上限を指定します。残高を共有するには `{ limitTokens, usedTokens, accountId }` を使います。 |
| `limits` | 起動時の上限 | 今回の呼び出し用の [ステップ数、トークン数、再試行回数、出力、タイムアウトを制限](invocation.md)。 |
| `output` | テキスト | [型付きの結果](invocation.md#get-a-typed-result)を取得するには、JSON Schema 入力コンバーターを備えた Standard Schema を指定します。 |
| `signal` | キャンセルなし | リクエストまたは中止コントローラーの `AbortSignal` を渡します。 |

[予算](usage.md)では `maxTurnTokens`、トランザクション対応の `store`、[`holdTtlMs`](usage.md#abandoned-reservations)、または `limitTokens` の代わりに `monthlyTokens` も指定できます。アカウント ID がない場合、実行ごとの上限は所有者のスコープに従います。起動時の上限はエージェント全体に適用されます。会話 ID を変更してもアカウントはリセットされません。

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

各イベントには、試行 ID（`runId`）、ルート実行 ID（`rootRunId`）、1 から始まる `sequence`、ミリ秒単位の Unix タイムスタンプ（`timestamp`）が含まれます。試行内では連番で順序を判断します。ストリームでも番号が維持されるため、欠番はサーバー限定イベントの可能性があります。復旧すると新しい試行が始まります。同じチェックポイント付き実行で複数の試行にまたがる料金を集計するには `usage.recorded.entry.runId` を使ってください。`entry.id` で重複を除きます。オブザーバーが失敗した場合や誰もストリームを読まない場合も、使用量の計上には内部台帳を使います。

無効なメッセージや形式が不正なスレッド ID は、実行前にエラーの RunResult を返します。この場合、イテレーターは `run.completed` だけを返し、サーバーオブザーバーにはイベントが届きません。形式が正しく未登録の ID はストアを検索するため実行に入り、開始・終了の両イベントを発行します。どちらもモデルは呼び出しません。

実行は直ちに始まります。`events` の読み取りは任意です。有効な実行では `run.started`、進捗、最後に `result` と同じ RunResult を含む `run.completed` が発行されます。完了時も終了理由を確認してください。実行が拒否された場合、イテレーターと結果の両方で失敗が報告されます。キャンセルにはシグナルを渡します。最後のイベントにはサーバーの診断情報が含まれるため、そのままブラウザーに転送しないでください。

## 実行状況の監視

独自の応答プランでは `replies.onEvent` と共に `onEvent(event)` を `createAgent` に渡します。同じエントリーポイントから読み取り専用の判別可能なユニオン型 `AgentEvent` をインポートします。受け付けられた実行ごとにランダムな `runId` が生成されます。共有エージェントでは同時実行のイベントが混在する場合があります。`(runId, stepId)` の組を使って進捗を `turn.trace` と関連付けます。ID は診断用であり、認証情報としては使えません。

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
| `createAgent({ model, tools, request })` | `prepare` でスコープを限定した移植可能なツール | `allow` を検証後、準備前に実行 |
| `createAgent({ model, tools, replies })` | テキストには名前付きの読み取り、型付き応答には終了ツール | トークン上限または `maxOutputTokens` 付きの予約 |

SDK アダプターはルートの `tool` ビルダーで作成したツールを受け付けます。構造化エンドポイントでは、[`assistant.handle(request)`](http.md#return-an-http-response) の呼び出し前にリクエストを認証・認可してください。

## TypeScript のセットアップ

ルートのエントリーポイントでは Core だけで直接接続のプロバイダーを使えます。SDK モデルをラップするには、`@agent-inside/core/ai-sdk` から `aiSdk` をインポートします。Node の HTTP 型と Buffer 型に合わせて、対応する `@types/node` を開発依存関係に含めてください。最初の会話の例は TypeScript 5.9、`strict`、`NodeNext` で検査しています。

さらに `exactOptionalPropertyTypes` を有効にすると、AI SDK 6.0.220 の宣言ファイルでジェネリックツールの型エラーが報告されます。プロジェクトで許容できるなら `skipLibCheck` で宣言の検査を省略しつつ、アプリの型検査を維持できます。直接接続の `/structured` エントリーポイントは AI SDK に依存せず、厳密なオプションプロパティと宣言全体の検査を有効にしてテストしています。

[ソースマップ](../../sdk/typescript/core/src/README.md)では、公開 API と振り分け、実行、コンテキスト、プロバイダーの各モジュールの対応を確認できます。

ローカルビルドを別のアプリで試すには[Core ワークスペースをパッケージ化](../../CONTRIBUTING.md#try-the-package-in-another-project)してください。

## 公開 API の範囲

エージェント、ツール、権限、HTTP リクエストの解析、エラーにはまず `@agent-inside/core` を使います。ブラウザーからのリクエストには `/client`、モデルへの接続には `/provider`、アプリのストアの確認には `/testing` を使います。

| タスク | インポート元 |
| --- | --- |
| ツールマップの紐付け、プレビューの派生、読み取りの保護 | `/tools` |
| 型付きのアプリデータを返す | [`/structured`](structured.md) |
| 会話記録の保存やチェックポイントの検証 | [`/context`, `/context/schema`](context.md) |
| `scopeGrant` で検証済みの権限スナップショットを確認 | `@agent-inside/core` |
| 特定のモデルの SDK に接続 | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## 1.0 より前の互換性

[コンテキストのガイド](context.md)に会話記録、応答、保存用の公開ヘルパーを掲載しています。`/context` と `/context/schema` のその他のエクスポートは実験的です。内部ファイルはパッケージのエクスポートから除外しています。`turn.trace` の詳しい振り分け判断と月次台帳のレイアウトは実験的です。ライフサイクルの通知には `onEvent` を使います。バージョン付きスレッド形式には別の[ストレージの仕様](execution.md)があります。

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
