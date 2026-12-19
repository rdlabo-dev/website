---
title: "統一されたツール仕様への移行"
sourceRevision: 5e701f6555edaecda054be642ad9bd5886a3387c9a35fee3ade20b8c5fda518e
---

0.1.0 で作成した会話や承認待ちの操作がある場合は、新しいツールをデプロイする前に[アップグレード順序](#upgrade-order-from-010)を確認してください。

## 0.2.0 からのアップグレード

Agent Insideのパッケージを一緒にアップグレードし、Node.js 22以降のバージョンを使用してください。[Core のインポート](#core-imports)を更新し、もし使用している場合は、[NestJS モジュール](#nestjs)を置き換えてください。

すべてのモデル接続にルートの `createAgent` を使います。`@agent-inside/core/ai-sdk` からインポートしていた場合は接続だけをそこに残し、`model: aiSdk(languageModel)` を渡します。`createAgentHandler` と `createStructuredAgent` は `createAgent({ model, tools })` に置き換えます。戻り値には `typeof agent` を使います。`assistant.ask(question, signal)` を `agent.run(question, { signal })` に置き換えます。

`@agent-inside/core`から`ToolKind`と`tool`をインポートします。TypeScriptの文字列`'read'`、`'action'`、`'proposal'`を、`ToolKind.Read`、`ToolKind.Action`、`ToolKind.Proposal`に置き換えてください。シリアル化された値は、変わっていません。

`handleAgent`と、そのコールバックを削除してください。認証されたHTTPルートでは、JSONの場合は`(await agent.run(request, options)).toResponse()`を、SSEの場合は`agent.runStreamed(request, options).toResponse()`を返します。サーバーが提供するオプションの中で、権限、コンテキスト、スレッドの所有権を保持しておきます。セッションの更新やエラー処理については、[HTTP](http.md)を参照してください。

Core は[モデルによるレビュー](api.md#model-review)を適用し、必要な人間の承認を維持します。入れ子になったツール入力で、以前 Zod が破棄していた余分なキーを確認します。許可するフィールドを明示し、アプリが管理する識別子はコンテキストに保持します。

## 0.1.0 からの破壊的変更

チャット、型付き返信、MCP で 1 つの[ツール仕様](../tool-contract.md)を共有するようになりました。既存の承認ポリシーを維持します。プレビュー付きアクションから `approval` を削除すると、チャットでプレビューを表示できるようになり、実行には承認が必要になります。変更前に表示する全フィールドを確認してください。

直接登録する場合は、`createAgent({ provider, tools })`を`createAgent({ model: provider, tools })`に変更してください。既存のプロバイダーインスタンスは、再利用することができます。

影響を受けたパッケージやアプリケーションコードを、一緒にアップグレードしてください。廃止期間も、互換性のあるアダプターも、中間パッケージのリリースもありません。

**デプロイ前**件の在庫は、承認が必要であり、未処理の注文もあります。レガシー確認では、要約とバージョンが保存されます。、その人がどのような変更や警告を確認したかを判断することはできません。新しいワーカーを起動する前に[切り替え手順](#cut-over-persisted-operations)に従ってください。

## Core のインポート

`tool`、`ToolKind`、共通の型を `@agent-inside/core` からインポートします。`bindTools` は引き続き `@agent-inside/core/tools` を使います。`createAgent` と予算、イベント、スレッド、使用量の共通型はルートからインポートします。プロバイダーがトークン数を省略した場合の `null` を処理します。

`scopeGrant` のインポート元を `@agent-inside/core/access` から `@agent-inside/core` に変更します。Auth と Core は同時に更新します。Auth でも同じ Rust のスコープ検査を使います。

ルートは `readAgentRequest`、`AgentErrorCode`、`agentError`、`errorMessage` もエクスポートします。`/http` と `/errors` からのインポートを削除します。

実験的なエントリポイントと`/presentation`は削除されました。カスタム接続を行うには、`defineProvider`と`createAgent({ model })`を使用してください。`/provider`から`DecisionProvider`と`StructuredTransport`をインポートします。[構造化された応答](structured.md)を使って、自分のレンダラーにデータを提供してください。低レベルのセッション制御やA2UIカタログには、公開されている代替手段はありません。

## NestJS

Coreをアップグレードする際には、`@agent-inside/nestjs`をアンインストールしてください。`AgentInsideModule.forRoot(services)`を、`{ provide: INVENTORY_AGENT, useValue: services }`を使ってNestJSプロバイダーに置き換えてください。`forRootAsync`の場合は、モジュールの`providers`配列に、既存のファクトリや依存関係をそのまま保持してください。

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

`INVENTORY_AGENT`を`Symbol('INVENTORY_AGENT')`で一度定義し、その後、`@Inject(INVENTORY_AGENT)`をコントローラーで使用してください。もし`@InjectAgent()`や`@InjectMcpServer()`を使用した場合は、servicesオブジェクトを注入し、その`agent`や`mcp`プロパティを利用してください。各名前で登録されたデータごとに、別々のトークンを使用してください。[在庫管理モジュール](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts)と[コントローラー](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts)をご覧ください。

## 0.1.0 からのアップグレード順序

1. Coreのクライアントとイベントデコーダー**新しい承認フローを有効にする前に**をアップグレードします。たとえ、どのアクションにもタイトルがない場合でもです。0.1.0のクライアントでは、要約情報、中断のID、有効期限のみが保持されます。それは、`changes`、`warnings`、`title`を静かに捨て去ります。変更された料金と警告内容を確認し、承認状況を確かめてください。決定ボタンを有効にする前に、両方を表示してください。存在する場合は、`title`を表示し、ツールの名前を呼び出しや権限の設定に使用します。従来の方法で顧客との関係を維持したり、顧客がすべての必要な証明を提出できるまで、承認を無効にしておく必要があります。
2. 新しい書き込み側より先にストレージの読み取り側を更新します。`previewJson` 内のプレビュー全体と、保留中の操作および実行権取得済みの操作の予算スコープを理解できる必要があります。ツールを変更する前に[切り替え手順](#cut-over-persisted-operations)に従います。
3. npmパッケージを一緒にアップグレードしましょう。現在、Authには対応するCoreのピアが必要です。OpenTelemetry は既存の API を維持します。任意のカスタム認証ストアや委任コードを確認してください。リソースの制限を保持し、それらが現在のメンバーシップ条件に合致しているかを確認します。また、実施できないような資金援助は拒否します。同意については[Auth](../../sdk/typescript/auth/README.md)を、そしてステップアップについてはOAuthを参照してください。
4. MCP の全キーを `^[A-Za-z0-9._-]{1,128}$` と照合します。大文字と小文字は区別されます。無効なキーはクライアント呼び出し、ツール注釈、許可リストで一斉に改名します。古い操作を完了させるワーカーでは旧名を維持します。MCP サーバーをリクエスト間で再利用します。既定の毎秒 100 回の呼び出し上限と[通信時の動作](../../sdk/typescript/mcp/README.md#wire-behavior)を確認します。
5. ルーティングデータの送信先を確認します。モデル階層とレビューのルーティングは[接続](providers/chat-completions.md#migrating-independent-reviewers)に設定します。

## 旧 API を置き換える

| 以前の API またはパターン | 移行 |
| --- | --- |
| AI SDK `tool()`、`@agent-inside/core/ai-sdk`の`tool()`、生のSDKツール、そして`fromAiSdkTool()` | `@agent-inside/core`から`tool`を使って、再びハンドラを定義してください。SDKのオブジェクトを、定義の中に広げてはいけません。 |
| 直接接続モデルに渡していた手書きの `ReadTool` オブジェクト | `@agent-inside/core` の `tool({ kind: ToolKind.Read, description, inputSchema, execute })` を登録します。マップのキーを名前にし、検証を `inputSchema` に移します。ハンドラーは解析済み引数を直接受け取ります。 |
| `defineTool()`, `defineTerminalTool()` | Coreのツールを`createAgent`に渡します。渡すツールの名前を記載したマップです。その名前を、マップキーに移動させてください。ホストには、プレゼンテーション機能や、構造化された返信機能を保持させておきます。 |
| `approvedAction(...).approve` | そのヘルパーを、Coreアクションに展開してください。このヘルパーは、信頼性の高い、使い捨てのホストレシートを使用します。その低レベルのメソッドの名前は、今では`consume`と呼ばれています。 |
| 暗黙の種類や、ハンドラレスな書き込み | `@agent-inside/core`から`ToolKind.Read`、`ToolKind.Action`、`ToolKind.Proposal`のいずれかを使用してください。提案には何の処理も行われず、実行されることはありません。 |
| `ServerTool`, SDK `ToolExecutionOptions` | 登録されているツールの種類を推測してください。読み取り、ポリシー、プレビューには `ToolContext<Services>` を、書き込みには `ActionContext<Services>` を使用します。 |
| `toolContext(options)`、`experimental_context`、`toolProgress(options)` | `options.context` を使い、`options.abortSignal` を転送し、`options.toolCallId` を追跡します。段階やツールのイベントには `runStreamed()` を使います。`options.progress` を渡せるのは独自に `bindTools()` を呼ぶ場合だけです。 |
| SDK `messages` | 操作に必要な、信頼できる情報のみをアプリケーションのコンテキストを通じて送信します。 |
| `toAiSdkTools()` | その地図を、直接エージェントに渡してください。カスタムプロトコルアダプターを使用する場合は、ツールサブパスから`bindTools`を使用してください。 |
| `needsApproval`、`approve()`、`Confirmation` | 確認が必要な変更には `ToolPreview` を返す `preview` を実装します。本人の判断はホストで取得します。 |
| ツール権限マップ | ツールごとに `enabled` を定義し、ホストから信頼できるコンテキストを返します。 |
| `defineReads()`、`RegisterReads`、`ReadCatalog` | 画面と MCP で同じ読み取りマップを共有します。 |

`request`、`prepare`、`replies`、`agent.plan()` を削除します。独自の本文の検証と即時応答はホストで処理します。直接読み取りには[ツールカタログ](tools.md)を使います。非公開サービスは `context`、ターンの公開データは `ephemeral` として渡します。型付き返信や[画面での提案](screen.md)には[実行時の出力](structured.md)を使います。`RequestAgent` を `typeof agent` に置き換えます。

`createAgent` には `model` と `tools` だけを残します。以前のキーは値が undefined でも拒否されます。

| 旧オプション | 移行先 |
| --- | --- |
| `auth` | サーバーで[スコープとコンテキスト](http.md#per-user-tool-permissions)を渡します。Bearer 認証は MCP に残します。 |
| `storage`、`execution` | `agent.threads({ conversations, artifacts }, execution)` が返すハンドルを使います。 |
| `budget`、`limits` | 呼び出しごとに[ユーザー別の利用枠](usage.md#per-user-allowances)を渡します。`storage.usage` を `budget.store` に移します。 |
| `instructions`、`onEvent` | 続行時も含め、呼び出すたびに渡します。 |
| `rates`、`modelInputBytes` | モデル接続で `modelHistory` と一緒に設定します。 |
| `maxToolOutputBytes` | 実行ごとに `limits.maxToolOutputBytes` を設定します。 |

所有者キーを切り替える前に、元のハンドラーで保留中の書き込みを確定させます。新しいスコープで新規スレッドを開始します。新規実行を受け付ける前に、無名の残高を当該期間の精算済み `usedTokens` とともに固定名のアカウントに移行します。バージョン付きスレッドでは移植可能なアクションから割り込みを推論するため、割り込みフラグを削除します。途中結果を保持するにはチェックポイントを明示的に有効にします。

`calendar` と MCP の `timeZone` を具体的な ISO 日付入力に置き換えます。店舗の営業日は実行時の指示で渡します。更新前に旧バージョンで保留中の操作を完了し、読み取りチェックポイントを復旧または破棄します。新しいデコーダーは実行バージョンを変更しても `execution.calendar` を含む旧チェックポイントを拒否します。保存済みスレッドでは実行バージョンを上げます。新しい日付依存の実行では、元の営業日と週の区切りを実行 ID ごとに保持し、[復旧時](./execution.md)に `instructions` で渡します。取得できなければ読み取り専用チェックポイントを破棄し、ユーザーに日付を確認します。

`models` と `reviewer` を接続に移します。`contextBytes` と `recall` は削除します。必要な情報はアプリで検索します。レビュー、履歴の圧縮、再試行は Core が処理します。

`guardReads`、`draftReply`、`formatReply`、`formatToolError`、`ChatRead`、`DraftRead`、`FormattedRead` のインポートを削除します。アプリの読み取りを直接渡します。

登録済みの読み取りには `typeof stock` を使い、結果は `tool()` に推論させます。`screenReply`、`replyTools`、`fromEvidence` は削除します。読み取りで公開データを返し、実行時に返信スキーマを選びます。結果には `RunResult`、会話には `agent.startThread()` を使います。`ScreenReply` は画面スキーマから推論される出力に置き換えます。

エージェントを呼ぶ前にホストが呼び出し元を認証し、店舗へのアクセス権がなければ拒否します。`context` を省略してもすべての読み取りが無効になるわけではありません。`enabled` で利用可否を確認し、サービスでレコードへのアクセスを制御します。

`outputSchema` がなくても読み取り結果はモデルに届くことがあります。公開可能な根拠だけを返します。以前フォーマッターで隠していたフィールドを確認し、非公開 UI データはアプリに保持します。

共有ガード、認可済みカタログ外のレンダラー、トピックごとの独立した根拠、代替情報源の制限に依存する場合は旧バージョンを維持します。移行時にこれらのチェックを外してはいけません。

AI SDKモデルの接続を、`@agent-inside/core/ai-sdk`まで維持してください。そのプロバイダーが提供するツールでは、SDKの承認が必要となります。実行時に制御が必要な操作については、ローカルなアクションを使用してください。Core のツール定義は、何もインストールすることなく機能します。`ai`

## 各操作を一度だけ定義する

以下の在庫管理サービスは、認証されたテナントにのみ適用されます。そのwriteメソッドは、バージョンをチェックし、その結果を指定されたキーに記録します。

```ts
import {
  ToolKind, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  canRead: boolean; canWrite: boolean;
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  enabled: (ctx: Services) => ctx.canRead,
  description: 'Look up current stock.',
  inputSchema: item,
  outputSchema: z.object({ quantity: z.number().int() }),
  async execute({ sku }, { context }: ToolContext<Services>) {
    const { quantity } = await context.inventory.get(sku);
    return { quantity };
  },
});

const updateStock = tool({
  kind: ToolKind.Action,
  enabled: (ctx: Services) => ctx.canWrite,
  description: 'Set stock for one item.',
  inputSchema: item.extend({ quantity: z.number().int().nonnegative() }),
  outputSchema: z.union([
    z.object({ quantity: z.int().nonnegative() }),
    z.object({ status: z.literal('version_conflict') }),
  ]),
  approval: 'required',
  async preview({ sku, quantity }, { context }: ToolContext<Services>) {
    const current = await context.inventory.get(sku);
    return {
      revision: current.version,
      summary: `Set ${sku} stock from ${current.quantity} to ${quantity}?`,
      changes: { quantity: { before: current.quantity, after: quantity } },
    };
  },
  execute({ sku, quantity }, { context, expectedVersion, idempotencyKey }: ActionContext<Services>) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing write preconditions');
    return context.inventory.updateOnce(sku, quantity, expectedVersion, idempotencyKey);
  },
  toModelOutput: result => 'quantity' in result
    ? { quantity: result.quantity }
    : { status: result.status },
});

export const tools = {
  getStock,
  updateStock,
};
```

`preview` だけを指定すると、アクションのアクセスチェックの下でチャットに予測を提供できます。承認ポリシーを明示するとプレビューはアクション内に限定されます。別の利用者には独立した見積もりを読み取りとして登録します。クライアントが既存の MCP 名に依存する場合はマップのキーにその名前を維持します。

チャットと MCP に `tools` を直接渡します。カタログへのアクセスを[リクエストコンテキストと所有者スコープ](tools.md#share-tools-across-requests)に置き換えます。プレビュー前と実行時を含め、対象のチェックはサービスに移します。委任された認証情報は [Auth](../../sdk/typescript/auth/README.md) で解決します。ホストが管理する MCP の判断には [consumeApproval](../../sdk/typescript/mcp/README.md#host-approval) を使います。

`paginate`を読み取り状態に保ちます。ストリーミングで得られる結果としては、最終的な出力がそのまま表示されます。また、空のストリームの場合は`undefined`が返されます。最終的な読み取り値を、`outputSchema`で確認してください。アクションを行う場合は、出力の検証前に`toModelOutput`を使用して公開フィールドをプロジェクトします。また、公開されたチャットの受領証を得るには`reply`を使用します。

## 既存の承認コールバックをすべて確認する

- `approve: () => true`が実際に何を意味するのかを確認してみましょう。`'not_required'`を選択するのは、即時実行が安全である場合、または信頼できる層がその決定を強制している場合に限ります。承認の際には、否認の規則を維持しておく必要があります。`'required'`のリクエストに対して、確認を求められており、アクセスを拒否されていません。
- `'required'`や、`approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'`のような関数も、プレビューが必要です。ホストは、`execution.requireApproval`を使ってポリシーを厳格にすることができます。そのポリシーに従って処理されるすべてのアクションについて、プレビューを提供してください。
- もし、モデルが提案された変更内容を再検討する必要がある場合は、`execution.reviewPreview`を、`'continue'`または`'stop'`を返す非同期コールバックに設定してください。修正なしで、表示用のフィールドが受け取られます。引き続き行動を続けるには、ポリシーで定められた人間の承認が必要です。
- 副作用のないプレビューを保持してください。最大で16キビのデータを返します。そのデータには、空白のない文字列JSON、非空白の文字列`revision`と`summary`、オブジェクト`changes`、そしてオプションとして文字列`warnings`が含まれています。各変更には、`before`、`after`のいずれか、またはその両方が含まれています。料金、目標値、その他の重要な事実も含めてください。決して、秘密を表示フィールドに表示してはいけません。
- `execute`に記載されている正規化された引数を使用してください。書き込みトランザクションにおいて、認証を実施し、`expectedVersion`も必ず適用してください。操作が**何も変更されなかった場合**回行われた場合にのみ、`{ status: 'version_conflict' }`を返します。業務サービスに冪等性キーと結果を永続化します。ランタイムだけでは別システムへの厳密に一度の配信を保証できません。

## 永続化した操作を切り替える

1. 古いデプロイメントに対して、新しい書き込みを許可しないようにしてください。確認が必要な場合は、その処理を完了させるか、期限が切れるまで待つ必要があります。古いハンドラーを廃止する前に、請求された金額や不確かな記録を、実際の帳簿と照合して正確に修正する必要があります。受領書や、不透明な保管記録を保持しておく必要があります。元の認証主体、テナント、予算アカウント、業務キーを保持します。旧形式の実行権のキーと業務キーが異なる場合は手動で照合します。
2. 旧ワーカーで実行中の処理が完了するのを待ちます。この互換性のないデプロイメントでは、`execution.version`を変更する必要があります。プレビューを捏造したり、以前の判断を流用したりして保留中の記録を移行してはいけません。もし、以前の承認がまだ有効である場合は、書き込みが行われていないことを確認した上で、再び処理を行い、新しい決定を得るようにしてください。
3. 永続的な `storage.conversations` とワーカー間で共有する `withLock` を使い `agent.threads({ conversations }, { version: 'inventory-v2' })` を呼び出します。各リクエストを信頼できるテナントとユーザーのスコープに紐付け、再開時には権限とサービスを更新します。
4. 現在のサマリー、変更内容、警告情報、および有効期限を表示します。明示的な人間の決定によって、`{ interruptId, approved }`のみが前もって送信されます。変更されたプレビューでは、新しいIDを持つ別の中断が返されることがあります。また、有効期限も元のままです。もう一度表示してください。モデルによる応答は、その操作を承認することはできません。
5. 送信後に接続が切断された場合は、不確実な結果として扱います。`reconcile`を使って帳簿を確認し、`'completed'`、`'not_executed'`、`'unknown'`を返してください。実行権を取得済みで結果不明の操作はブロックしたままにします。処理結果の記録の欠落や出力の整形失敗を修復するために書き込みを繰り返してはいけません。

ロールバックの際には、未完成の操作を、それらを作成した実行環境に移行させます。もし、その作業員が利用できない場合は、記録を保持し、業務の帳簿を確認してください。失敗した検索結果を、新しいリクエストとして扱ってはいけません。[継続的なアップグレード](execution.md#rolling-upgrades)を参照してください。

完全なリクエストとリザーブの流れについては、[確認と復元のガイド](confirmation.md)と[オフラインでの承認の例](../../examples/typescript/approval.mjs)を参照してください。
