---
title: "統一されたツール仕様への移行"
sourceRevision: 74ab4e3158db314f7ec19da957c3686bf4ff5ee9ef79e05412c524d809f8f865
---

0.1.0 で作成した会話や承認待ちの操作がある場合は、新しいツールをデプロイする前に[アップグレード順序](#upgrade-order-from-010)を確認してください。

## 0.2.0 からのアップグレード

Agent Insideのパッケージを一緒にアップグレードし、Node.js 22以降のバージョンを使用してください。[Core のインポート](#core-imports)を更新し、もし使用している場合は、[NestJS モジュール](#nestjs)を置き換えてください。

すべてのモデル接続にルートの `createAgent` を使います。`@agent-inside/core/ai-sdk` からインポートしていた場合は、接続部分だけをそこに残し、`model: aiSdk(languageModel)` を渡します。`createAgentHandler` を [request オプション](screen.md) に、`/structured` の `createStructuredAgent({ provider, models, tools })` を `createAgent({ model: provider, models, tools, replies: {} })` に置き換えます。[応答設定](structured.md) は `replies` に移し、`StructuredAgent` の代わりに `typeof agent` を使います。`replies` を設定したエージェントで `assistant.ask(question, signal)` を `agent.run(question, { signal })` に変更します。

`@agent-inside/core`から`ToolKind`と`tool`をインポートします。TypeScriptの文字列`'read'`、`'action'`、`'proposal'`を、`ToolKind.Read`、`ToolKind.Action`、`ToolKind.Proposal`に置き換えてください。シリアル化された値は、変わっていません。

`handleAgent`と、そのコールバックを削除してください。認証されたHTTPルートでは、JSONの場合は`(await agent.run(request, options)).toResponse()`を、SSEの場合は`agent.runStreamed(request, options).toResponse()`を返します。サーバーが提供するオプションの中で、権限、コンテキスト、スレッドの所有権を保持しておきます。セッションの更新やエラー処理については、[HTTP](http.md)を参照してください。

デフォルトの[モデルによるレビュー](api.md#model-review)は、依然として`all`のままです。`writes`または`off`を選択すると、人間の承認が必要となります。入れ子のツール入力に、以前は Zod が破棄していた余分なキーがないか確認します。受け入れられるフィールドを明確に指定し、アプリが所有する識別子もその文脈の中で保持してください。

## 0.1.0 からの破壊的変更

チャット、構造化された計画、そしてMCPは、今では一つの[ツール仕様](../tool-contract.md)を共有しています。各アクションに対して、明確な承認ポリシーを設定してください。

直接登録する場合は、`createAgent({ provider, tools })`を`createAgent({ model: provider, tools })`に変更してください。既存のプロバイダーインスタンスは、再利用することができます。

影響を受けたパッケージやアプリケーションコードを、一緒にアップグレードしてください。廃止期間も、互換性のあるアダプターも、中間パッケージのリリースもありません。

**デプロイ前**件の在庫は、承認が必要であり、未処理の注文もあります。レガシー確認では、要約とバージョンが保存されます。、その人がどのような変更や警告を確認したかを判断することはできません。新しいワーカーを起動する前に[切り替え手順](#cut-over-persisted-operations)に従ってください。

## Core のインポート

`tool`、`ToolKind`、`createToolCatalog`をインポートし、`@agent-inside/core`からパーミッションや共有タイプも取得します。`bindTools`、`guardReads`、`previewOf`を`@agent-inside/core/tools`の中に保持してください。ルートから、`createAgent`のインポート、および共有された予算、イベント、スレッド、使用状況の種類を取得します。プロバイダがトークン数を省略した場合、ハンドル`null`を使用する。

`scopeGrant`を`@agent-inside/core/access`から`@agent-inside/core`に移動させます。Upgrade AuthとCoreを一緒に使用します。Authでは、同じRustの権限チェックが使用されています。

このルートは、`readAgentRequest`、`immediateReply`、`ImmediateReply`、`AgentErrorCode`、`agentError`、`errorMessage`もエクスポートします。`/http`と`/errors`から、インポートされたファイルを削除してください。

実験的なエントリポイントと`/presentation`は削除されました。カスタム接続を行うには、`defineProvider`と`createAgent({ model })`を使用してください。`/provider`から`DecisionProvider`と`StructuredTransport`をインポートします。[構造化された応答](structured.md)を使って、自分のレンダラーにデータを提供してください。低レベルのセッション制御やA2UIカタログには、公開されている代替手段はありません。

## NestJS

Coreをアップグレードする際には、`@agent-inside/nestjs`をアンインストールしてください。`AgentInsideModule.forRoot(services)`を、`{ provide: INVENTORY_AGENT, useValue: services }`を使ってNestJSプロバイダーに置き換えてください。`forRootAsync`の場合は、モジュールの`providers`配列に、既存のファクトリや依存関係をそのまま保持してください。

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

`INVENTORY_AGENT`を`Symbol('INVENTORY_AGENT')`で一度定義し、その後、`@Inject(INVENTORY_AGENT)`をコントローラーで使用してください。もし`@InjectAgent()`や`@InjectMcpServer()`を使用した場合は、servicesオブジェクトを注入し、その`agent`や`mcp`プロパティを利用してください。各名前で登録されたデータごとに、別々のトークンを使用してください。[在庫管理モジュール](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts)と[コントローラー](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts)をご覧ください。

## 0.1.0 からのアップグレード順序

1. Coreのクライアントとイベントデコーダー**新しい承認フローを有効にする前に**をアップグレードします。たとえ、どのアクションにもタイトルがない場合でもです。0.1.0のクライアントでは、要約情報、中断のID、有効期限のみが保持されます。それは、`changes`、`warnings`、`title`を静かに捨て去ります。変更された料金と警告内容を確認し、承認状況を確かめてください。決定ボタンを有効にする前に、両方を表示してください。存在する場合は、`title`を表示し、ツールの名前を呼び出しや権限の設定に使用します。従来の方法で顧客との関係を維持したり、顧客がすべての必要な証明を提出できるまで、承認を無効にしておく必要があります。
2. 新しい記憶装置を使用する前に、既存の記憶装置の読み取り機能を更新する必要があります。彼らは、`previewVersion: 1`や、未処理の業務や請求に関する予算範囲を理解している必要があります。ツールを変更する前に、[切り替え](#cut-over-persisted-operations)を実行してください。
3. npmパッケージを一緒にアップグレードしましょう。現在、Authには対応するCoreのピアが必要です。OpenTelemetry は既存の API を維持します。任意のカスタム認証ストアや委任コードを確認してください。リソースの制限を保持し、それらが現在のメンバーシップ条件に合致しているかを確認します。また、実施できないような資金援助は拒否します。同意については[Auth](../../sdk/typescript/auth/README.md)を、そしてステップアップについてはOAuthを参照してください。
4. すべてのMCPキーを`^[A-Za-z0-9._-]{1,128}$`と照合して確認してください。名前は、大文字と小文字を区別します。クライアントの呼び出しや、ツールのアノテーション、許可リスト内で、無効なキーを再命名します。制限条件には、文字列`preview_`の8文字を含める必要があります。古い名前をそのまま残し、古い運営方式を維持していくのです。MCPサーバーを、複数のリクエストで再利用してください。毎秒 100 回という既定の呼び出し上限と [通信時の動作](../../sdk/typescript/mcp/README.md#wire-behavior) を確認します。
5. ルーティングデータがどこに保存されるかを確認してください。現在、独立したレビュアーが、レビューの仕事を担当しています。分類は、主要な接続を利用して行われます。もし、以前にラッパーが明示的な分類を強制していた場合は、その分類を`defineProvider({ ...options, decide })`に移動させます。[レビュアーのルーティング](providers/chat-completions.md#migrating-independent-reviewers)を参照してください。

## 旧 API を置き換える

| 以前の API またはパターン | 移行 |
| --- | --- |
| AI SDK `tool()`、`@agent-inside/core/ai-sdk`の`tool()`、生のSDKツール、そして`fromAiSdkTool()` | `@agent-inside/core`から`tool`を使って、再びハンドラを定義してください。SDKのオブジェクトを、定義の中に広げてはいけません。 |
| `defineTool()`, `defineTerminalTool()` | Coreのツールを`createAgent`に渡します。渡すツールの名前を記載したマップです。その名前を、マップキーに移動させてください。ホストには、プレゼンテーション機能や、構造化された返信機能を保持させておきます。 |
| `approvedAction(...).approve` | そのヘルパーを、Coreアクションに展開してください。このヘルパーは、信頼性の高い、使い捨てのホストレシートを使用します。その低レベルのメソッドの名前は、今では`consume`と呼ばれています。 |
| 暗黙の種類や、ハンドラレスな書き込み | `@agent-inside/core`から`ToolKind.Read`、`ToolKind.Action`、`ToolKind.Proposal`のいずれかを使用してください。提案には何の処理も行われず、実行されることはありません。 |
| `ServerTool`, SDK `ToolExecutionOptions` | 登録されているツールの種類を推測してください。読み取り、ポリシー、プレビューには `ToolContext<Services>` を、書き込みには `ActionContext<Services>` を使用します。 |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | `options.context`と`await options.progress?.(stage, detail)`を使用してください。`options.abortSignal` を転送します。トレーシングには`options.toolCallId`を使用してください。 |
| SDK `messages` | 操作に必要な、信頼できる情報のみをアプリケーションのコンテキストを通じて送信します。 |
| `toAiSdkTools()` | その地図を、直接エージェントに渡してください。カスタムプロトコルアダプターを使用する場合は、ツールサブパスから`bindTools`を使用してください。 |
| `needsApproval`, `approve()`, `Confirmation` | 明確な`approval`ポリシーを選択し、`preview`を実施して`ToolPreview`を返します。その人の決定を、ホスト側で集めてください。 |
| `definePermissions(...).tool()`, `PermissionedTool`, `RegisterTool`, カタログ `register` のコールバック | `createToolCatalog(entries)` を使います。`definePermissions`は、パーミッションネームを確認するために保持しておきます。所有者に紐付いた API には、`ToolRegistration`、推論されたカタログの型、または `ScopedCatalog` を使います。 |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | 読み取り回数が多い場所の地図を共有しましょう。共有された入力チェックを行うために、`guardReads`を適用してください。画面の側に、`formatReply`、`draftReply`、`policies`、`formatToolError`を配置してください。 |

AI SDKモデルの接続を、`@agent-inside/core/ai-sdk`まで維持してください。そのプロバイダーが提供するツールでは、SDKの承認が必要となります。実行時に制御が必要な操作については、ローカルなアクションを使用してください。Core のツール定義は、何もインストールすることなく機能します。`ai`

## 各操作を一度だけ定義する

以下の在庫管理サービスは、認証されたテナントにのみ適用されます。そのwriteメソッドは、バージョンをチェックし、その結果を指定されたキーに記録します。

```ts
import {
  ToolKind, createToolCatalog, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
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

export const tools = createToolCatalog({
  getStock: { tool: getStock, permissions: ['inventory:read'] },
  updateStock: {
    tool: updateStock,
    permissions: ['inventory:read', 'inventory:write'],
    preview: { permissions: ['inventory:read'] },
  },
});
```

`{ getStock, updateStock }`を直接使用するのは、カタログの権限が不要な場合に限ります。すべてのカタログエントリには、非空で有効な権限リストが必要です。リストに記載されているすべての権限を許可する必要があります。[エージェントの認証](../../sdk/typescript/auth/README.md)または[MCP 認証](../../sdk/typescript/mcp/README.md)を使用して、保護されたマップを利用してください。呼び出しのたびにサービス内で対象の所有権を確認します。

オーナー専用のカタログを利用する場合は、`createToolCatalog(entries, { visible, authorize })`を使用してください。`rule.permissions` を参照するようコールバックを更新します。`.access()`、`.tools`、`.read(originalRead, input, services)`を保持してください。スコープ付きのホストの処理記録では、アクション自体の `'required'` ポリシーを満たせません。スタンドアロン版やMCPの呼び出しでは、中断されたエージェントを再開することはできません。その決定を、認証されたエージェントを通じて処理してください。ホストが管理するMCPの決定については、認証された要求に対して`consumeApproval`の供給を行います。[ホストによる承認](../../sdk/typescript/mcp/README.md#host-approval)を参照してください。

### 変更を試算できるユーザーを選ぶ

この例では、`preview_updateStock`を通じて、在庫情報と予測情報を共有しています。、もし彼らが全体の表示を見ることができない場合は、その登録の`preview`を解除してください。アクションのプレビューコールバックを、承認のために保持しておきます。書き込みの権限は別に管理します。両方の操作の所有権を確認してください。このフレームワークは、両方の情報が得られる場合に、その情報を補完するものです。変更を行う前には、追加の指示やプレビューの呼び出しは必要ありません。

単独の読み取り、独自の名前を付ける場合、`catalog.read` に渡す読み取りでは、登録前に `@agent-inside/core/tools` の `quote: previewOf(updateStock)` を使います。各操作について、1つのアプローチを選んでください。プレビューコールバックだけで、予測結果を承認フロー内に保持することができます。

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
3. 永続的な `storage.conversations` とワーカー間で共有する `withLock` を使って `execution: { interrupts: true, version: 'inventory-v2' }` を有効にします。各リクエストを、認証されたプリンシパル、または信頼できるテナントやユーザーのスコープに紐付けます。再開時に権限とサービスを更新します。
4. 現在のサマリー、変更内容、警告情報、および有効期限を表示します。明示的な人間の決定によって、`{ interruptId, approved }`のみが前もって送信されます。変更されたプレビューでは、新しいIDを持つ別の中断が返されることがあります。また、有効期限も元のままです。もう一度表示してください。モデルによる応答は、その操作を承認することはできません。
5. 送信後に接続が切断された場合は、不確実な結果として扱います。`reconcile`を使って帳簿を確認し、`'completed'`、`'not_executed'`、`'unknown'`を返してください。実行権を取得済みで結果不明の操作はブロックしたままにします。処理結果の記録の欠落や出力の整形失敗を修復するために書き込みを繰り返してはいけません。

ロールバックの際には、未完成の操作を、それらを作成した実行環境に移行させます。もし、その作業員が利用できない場合は、記録を保持し、業務の帳簿を確認してください。失敗した検索結果を、新しいリクエストとして扱ってはいけません。[継続的なアップグレード](execution.md#rolling-upgrades)を参照してください。

完全なリクエストとリザーブの流れについては、[確認と復元のガイド](confirmation.md)と[オフラインでの承認の例](../../examples/typescript/approval.mjs)を参照してください。
