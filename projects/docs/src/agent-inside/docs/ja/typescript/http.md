---
title: "HTTP"
sourceRevision: b2d1e05bff88bf5bc86053e87684b6e64f4b26b2448ba1534bb4d586cc85f632
---

スタッフがアプリから在庫を確認できるようにします。各リクエストを、呼び出し元がアクセスできるレストランに紐付けます。

## 既存のエージェントを公開する

認証やリクエストのサイズの確認が完了した後、そのFetchリクエストを、既存のエージェントに渡します。CoreおよびAI SDKのエージェントの両方が、これらの方法をサポートしています。

```js
// 1 件の質問に対し、進捗と最終回答を送信します。
export function POST(request) {
  return agent.runStreamed(request, { threadId: null }).toResponse();
}
```

JSONの場合は、`return (await agent.run(request, options)).toResponse()`を使用してください。このメソッドは、`Accept`の内容に関係なく、適切なフォーマットを選択します。最初の公開プログレスイベントで、ストリームが開放されます。それより前に拒否された場合は HTTP ステータスと JSON 本文が維持されます。開封後、このストリームは、クライアントが切断しない限り、1回の`reply`または`error`で終わります。応答ボディをキャンセルすると、実行中の処理が終了することを意味します。どちらの方法も、`request.signal`や、呼び出し元のシグナルも尊重します。

同じスレッド上でのリクエストは、待ち状態の順序で処理されます。ただし、最初のPOSTボディが読み取られている間も同様です。キューに並んでいるPOST処理をキャンセルすると、その処理の内容を読み込むことも、キューを進めることもなく、HTTP 499というエラーが返されます。サーバー上で、最初のリクエストが待つことができる時間を設定してください。

`handleAgent`から移動していますか？そのインポートやコールバック機能を削除します。リクエストを最初の引数として渡し、サーバー固有の設定は2番目の引数として保持します。もし、コールバックによってセッションが更新された場合は、ターンが終了した後でもその更新情報を保持しておきます。

JSONのPOSTメッセージを`{ "message": "How many bottles?" }`と共に送信してください。このハンドラーは、`createAgentClient`から送信されるマルチパートアタッチメントも受け取ることができます。バイナルデータをエージェントに送信する前に、そのデータの内容とMIMEタイプを確認してください。追加のボディフィールドは無効とされます。もしアプリが独自のフィールドを必要とする場合は、`@agent-inside/core`から`readAgentRequest(request)`を使用し、使用する前にその`context`を確認してください。権限、範囲、予算、およびスレッドの所有権を、サーバーの管理下に置いてください。

## 1 つのエージェントを共有する

同じチャットに対するリクエストを、セッションのスレッドIDを読み取る前に、一つずつ並べて処理します。最初のリクエストも同様です。同じユーザーを複数のワーカーで処理する場合は、スレッドストアと使用量台帳を永続化します。

ワーカーごとに一度モデルとツールを登録し、会話ストアを紐付けます。リクエスト時にユーザーを認証し、権限を解決してから `run` に非公開コンテキストを渡します。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// サーバー起動時
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock } }).threads(storage);

// 認証済みの POST ごとに呼び出します。
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Pick<Services, "inventory">,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    context: { ...context, canReadStock },
    budget: { limitTokens, usedTokens },
  });
  if (turn.finishReason === 'completed' || turn.finishReason === 'interrupted') session.threadId = turn.threadId;
  if (turn.errorCode === 'thread_not_found' && session.threadId === threadId) delete session.threadId;
  return turn.toResponse();
}
```

会話の記録がない、単一の質問の場合は、`threadId: null`を渡し、セッションの更新を省略します。認可、制限、使用量の計上は引き続き適用されます。承認や回復には、対話が必要です。

`preview`と`execute`の両方が、現在の`context`と`abortSignal`を受け取ります。決して、ツールの結果に秘密を隠してはいけません。各リクエストにおいて、アクセス権を再確認し、ユーザーが以前の履歴へのアクセス権を失った場合には、新しいスコープを開始します。チャットごとに、1つのセッションの内容のみを保持してください。

上記のハンドラーを、セッションロックの範囲内に囲む必要があります。リンクされたルートの例では、一つのプロセス内で一つのセッションオブジェクトを共有するようになっています。すべての作業者に対して、チャットIDの読み取りから保存までの間、共有セッションをロックしてください。最初のリクエストも含めてです。スレッドロックだけでは、新しいIDの割り当てを保護することはできません。[ルートの例](../../examples/typescript/server.mjs)を参照してください。

ストリーミングの場合、最初の進捗状況が通知されるとすぐに `run.toResponse()` を返してください。`run.result`が落ち着き、セッションの更新が完了するまで、セッションロックを維持してください。これは、セッションのキャンセル時も同様です。HTTP200という数値は、そのストリームが開かれていることを意味します。最後のターンで、スレッドIDを保存してください。ブラウザは、端末からの応答の中の`meta.threadId`でそれを受け取ります。

完了したテキストの返信には、`data.text`、`data.finishReason`、`meta.threadId`、`meta.usage.totalTokens`が含まれます。また、`meta.budget`も含まれる場合があります。JSON 会話の応答も同様に返ってきます。`X-Thread-Id`承認のプロンプトには、`data.text`と`meta.interrupt`が含まれています。トレースやサービスのコンテキストを秘密にしておくこと。

## ユーザーごとのツール権限

承認と復旧を含むすべてのリクエストで認証済みセッションから `scope` を導出します。テナント、ユーザー、選択したリソース、権限の取り消しや再発行で変わるメンバーシップのリビジョンを含めます。リクエストごとに新しいハンドルを紐付けます。

スナップショットには非公開オブジェクト、変動する権限には関数を渡します。Core はロック取得後に関数を呼び、実行直前に利用可否を再確認します。同じツールが別のレコードを操作するようになった場合など、ターンを拒否するには `null` を返します。元のサービスはターン中そのまま紐付きます。

```ts
const { tenantId, userId, shopId, revision } = session;
const scope = [tenantId, userId, shopId, revision];
const context = async () => {
  const member = await membership(tenantId, userId, shopId);
  return member?.revision === revision ? member.services : null;
};
return agent.handle(request, { scope, context });
```

在庫ツールに `enabled: (ctx: Shop) => ctx.canReadStock` を設定します。無効なツールは検出も直接実行もできません。書き込みを確定する前にサービスでレコードの所有権を検証し、変動するアクセス権を再確認します。

エージェントは順序にかかわらず有効なツール名の組で履歴を分けます。権限変更後は新しいチャットを開始します。同じツールが別のレコードを公開する場合に履歴を無効化するには `scope` に権限バージョンを含め、課金アカウントを維持するために固定の `budget.accountId` を設定します。古いレコードには引き続きストレージの保持ポリシーが適用されます。

アクセスが変更された場合は、チャットIDを削除し、以前のトランスクリプトも非表示にしてください。もし、サーバーが最初に不一致を検出した場合は、404エラーを返し、そのセッションの古いIDをクリアし、ユーザーに次のメッセージで新しいチャットを開始するように促します。可能性のある書き込みを、決して再実行してはいけません。同じ請求アカウントを維持してください。

## 非公開のコンテキストを読み取りに渡す

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});
```

`context.inventory`を、このリクエストにおいて、サインインしたユーザーがアクセスできるストアにバインドします。`sku`だけが、モデルから得られたものです。ユーザーが店舗を変更した場合は、再度アクセスを確立し、新しい店舗に関する会話を開始します。単にスレッドIDだけでは、アクセス権は得られません。

在庫管理サービスは、サーバー上に常に保持されます。返されるデータ量は、モデルやレビュアーに渡される可能性があります。ですから、回答に必要なフィールドのみを返すようにしてください。

## 管理対象の会話を保存する

`storage.conversations`を一度設定し、各チャットに対して1つのスレッドIDを保持してください。並行性や隔離については、[スレッドの保存](conversations.md#continue-a-thread)を参照してください。

## ブラウザークライアント

予約フローでは、ログイン済みの利用者にまず予約の選択画面がすぐに表示されます。この段階でトークンは消費しません。予約を選択すると、同じスキーマを使うクライアントに確認が届きます。対象のスコープに紐付いたスレッドで明示的に承認した場合だけ、予約人数が変更されます。[本番導入前の確認事項](examples.md#take-the-booking-example-to-production)を参照してください。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const chat = createAgentClient({ endpoint: '/assistant' });
const reply = await chat.send('How many bottles?');
if (reply.finishReason === 'completed') console.log(reply.data.text);
else console.log(reply.interrupt.summary);
console.log(reply.meta.usage.totalTokens, reply.meta.budget?.remainingTokens);
```

すべての成功したJSON応答や、終端状態のSSE`reply`には、`AgentResponse<T>`のエンベロープが付随しています。クライアントは、この送金フォーマットを確認し、`ClientResult<T>`を返します。テキストクライアントとスキーマクライアントの両方が使用量の計上とスレッドの識別に使える `meta` を公開します。ビジネスデータを読む前に、`finishReason`を確認してください。

- `completed`は`data`を暴露しています。標準的なスキーマを使用すると、配列、スカラー、または独自の`budget`フィールドを持つオブジェクトを検証することができます。
- `interrupted` は `interrupt` を暴露しており、また、非ゼロの `meta.threadId` も存在します。要約を表示し、認証されたエンドポイントを通じて決定内容を送信してください。このパスでは、ビジネス上の検証は行われず、ローカルでのテキストデータは変更されません。

形が崩れたレスポンスの場合、状態は502となり、`AgentClientError`が返されます。

```json
{"data":{"budget":15000},"meta":{"threadId":null,"usage":{"totalTokens":42}}}
```

複数部分からの入力については、[添付ファイルを送信する](client-input.md)を参照してください。

```ts
import { z } from 'zod';

const screen = createAgentClient({
  endpoint: '/screen',
  replySchema: z.object({ message: z.string() }),
});
const result = await screen.send('Stock?');
if (result.finishReason === 'interrupted') {
  console.log(result.interrupt.summary);
} else {
  console.log(result.data.message, result.meta.usage.totalTokens);
}
```

`{ onProgress: setProgress }`から`send`までを指定することで、ストリーミングルートの現在のステージを表示できます。完全な[イベントストリーム](api.md#streaming)は、サーバー上に保持されます。

クライアントは、JSONを処理し、UTF-8形式のイベントをストリーミングで処理します。また、`signal`を通じてキャンセル処理を行い、`AgentClientError`でサーバーエラーコードが発生した場合にも対処します。暗号化されたタイムラインにおいては、`history.prepare(message, context)`は`{ body, transcript }`を返すことがあります。クライアントは、完全な返答が得られた後にのみ、そのテキストを進めることができます。既に認証機能を提供しているトランスポートの場合は、既存のHTTPクライアントと共に`createReplyDecoder`を使用してください。

## HTTP レスポンスを返す

標準の会話では `agent.handle(request, { context })` が JSON と SSE を切り替えます。`run` と同じ信頼できるスコープを渡します。型付きデータには `run` を使い、出力する項目を明示します。

独自の本文ではハンドラーで入力を検証し、メッセージを `agent.run` に渡します。独自の応答には[型付き出力](structured.md)を、標準の JSON エンドポイントには `agent.handle(request, { context })` を使います。

### アシスタントのエラーを変換する

`agent.run()`の場合は、`turn.text`を表示する前に`turn.finishReason`を確認してください。失敗した場合、元の状態に戻り、既に行われた作業もそのまま続けられます。HTTPハンドラーは、対応するエラー応答を返し、セッションの保存をスキップします。欠落しているレビューは、`unavailable`です。却下された提案は、その努力を尽くした後、もはや無意味なものとなります。`exhausted`

既定のエラーには固定の `code` と英語の `message` が含まれます。クライアント側でこれらを翻訳するには `@agent-inside/core` から `AgentErrorCode` をインポートします。例えば、HTTP 429という表記は、`BudgetBusy`（予約待ちの状態）、`BudgetExceeded`（許可なし）、または`RateLimited`（リクエストの頻度）を意味することがあります。このアプリケーションは、自分の許容量が再設定される時を知っている。

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

進捗があった後、SSE `error`イベントには、さらに数字の`status`が付いたJSONのオブジェクトが含まれています。これは、以前の「ステータスのみを表示する」というイベントの代わりとなります。カスタムなレスポンスボディや、投げられる診断情報は、決してストリームにコピーされることはありません。エネルギーが尽きた場合のデフォルト値は422 (`Exhausted`)です。モデルが利用できない場合は503 (`Unavailable`)となります。キャンセルされた場合は499 (`Cancelled`)となります。これらのコードは、実行時に発生する障害を対処するためのものです。認証やボディの制限は、依然としてホスト側で行われます。
