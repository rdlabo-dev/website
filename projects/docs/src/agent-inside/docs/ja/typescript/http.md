---
title: "HTTP"
sourceRevision: b87418a339119eadcfddf97152b09b240e4267f97b9578268d5f1eed1e9e52e9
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

起動時には、ツール、モデルプロバイダー、インストラクション、コンパクション設定、およびストレージアダプターを登録する必要があります。各サーバーやワーカーに対して、共通の設定を使用して、1つのインスタンスを作成します。要求があった時には、ユーザーを認証し、彼らの権限を確認した後で、プライベートなコンテキストを`run`に渡します。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// サーバー起動時
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock }, storage });

// 認証済みの POST ごとに呼び出されます。
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Services,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    allowedTools: canReadStock ? ['stock'] : [],
    context,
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

[共有されている認証ポリシー](../../sdk/typescript/auth/README.md)については、手動で入力するコンテキスト名、スコープ名、ツール名の代わりに、確認された`principal`を提供してください。サーバーは、スレッドロックを取得した後に、権限を決定します。保存されている履歴情報を、主キー、アクセスバージョン、権限、利用可能なツールなどによって分類して表示します。メンバーシップを取り消した後、新しいアクセスバージョンを使用してください。このロックキーは、どのバージョンでも安定して機能します。ペルーンの予算は、スコープに関係なく、同じテナントとユーザーが使用されます。

独自の `AgentAuth` を使う場合、`scope: [user.id]` などの固定の所有者キーを使います。これは、デフォルトの請求アカウントを指定するものです。別のアカウントに課金すべき場合だけ `billingScope` を指定します。各リクエスト時に、`authorize`から現在の`accessVersion`と`credentialVersion`を返します。アイデンティティが無効になり、再発行される場合でも、権限が同じであっても、認証情報のバージョンを変更する必要があります。

以下の例では、手動での認証が使用されています。


サーバー側の認証を通過しました。`allowedTools`TypeScriptは、ツールマップから各名前を推測しています。必要であれば、各ロールごとにリストを一度だけ定義してください。実行時には、I/Oの待ち時間の前にスナップショットを取得し、登録されているハンドラーを再利用します。

| リクエストのオプション | 利用可能な操作 |
| ------------------------- | ------------------------------------------------------------------ |
| 省略時 | すべての登録されたツールです。この機能は、すべての人がアクセスできるカタログ用にのみ使用してください。 |
| `allowedTools: ['stock']` | スタックされているツールのみです。 |
| `allowedTools: []` | アプリケーションツールはありません。このモデルは、依然として質問に答えたり、質問を投げかけたりすることができます。 |

不明な名前の場合、また、推論の前に明確に `undefined` をスローする必要があります。決して、リクエストJSONをこれらのオプションに分けることはしないでください。基盤となるサービスにおいても、同じ認証処理を維持する必要があります。つまり、レコードへのアクセスや、書き込みを行う際の承認処理も同様です。アクセスを取り消すには、サービス側がその変更を実施する必要があります。

明示的なリストでは、重複と順序を無視して名前の集合ごとに履歴を分割します。省略や明示的なリストの記載には、別々のパーティションが使用されます。名前の集合が変わると、以前のメッセージ、観測結果、要約にはアクセスできなくなります。権限が変更された後、新しいチャットを開始してください。同じツールで閲覧できるレコードが変わった場合に履歴を無効にするには、`scope` に権限のバージョンを含めます。同じ課金アカウントを使い続けるには `budget.accountId` に固定値を設定します。古い記録については、引き続き、ご自身の保存ポリシーの対象となります。

アクセスが変更された場合は、チャットIDを削除し、以前のトランスクリプトも非表示にしてください。もし、サーバーが最初に不一致を検出した場合は、404エラーを返し、そのセッションの古いIDをクリアし、ユーザーに次のメッセージで新しいチャットを開始するように促します。可能性のある書き込みを、決して再実行してはいけません。同じ請求アカウントを維持してください。

## 非公開のコンテキストを読み取りに渡す

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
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

ビルド後に、[承認の例](../../examples/typescript/approval.mjs)を`node examples/typescript/approval.mjs`で実行します。ログインしたユーザーは、最初に、トークンなしで、すぐに予約の選択画面が表示されます。予約を選択した後、同じスキーマを使用して、確認メッセージが送信されます。スコープに関するスレッドでの明確な承認がなければ、参加者の数は変更されません。[生産時のチェック](examples.md#take-the-booking-example-to-production)を参照してください。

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

標準の会話では、`agent.handle(request, { context })` がネゴシエーションにより JSON または SSE を選びます。`run`と同じ信頼性の高い範囲やプリンターを提供してください。`run`を使用し、タイプ化されたデータに対して明示的な出力プロジェクションを行います。

カスタムな返信の選択肢や配信のハックについては、直接モデルと`replies`を使用してください。

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, tools, instructions, replies: {} });
return assistant.handle(request, {
  stream: true,
  defer: (work) => ctx.waitUntil(work),
});
```

デフォルトのPOSTボディは`{ message }`です。ホストが既にカスタムリクエストを解析し、有効化した場合は、`{ message: validatedText }`を`handle`に渡してください。その要求信号は、全体のトゥルンを通じて伝わっていくのです。プログラム的な呼び出しの場合、`ask(question, signal?)`は`{ reply, checkpoint, usage }`を返します。その返答は、拒否や失敗を示すものかもしれません。

`assistant.handle`は、リクエストが明示的に`text/event-stream`を優先する場合、SSEを選択します。そうでなければ、JSONが返されます。明示的な`stream`オプションを指定すると、ネゴレーションの結果は無効になります。そのストリームからは、`progress`が出てきて、その後に`reply`または`error`が続きます。各`progress`のイベントには、JSON個のオブジェクトが含まれており、そのオブジェクトには、文字列`stage`や、オプションとして文字列`detail`が付けられています。例えば、`{"stage":"interpret"}`のような形です。カスタムで設定されたSSEのクライアントは、詳細がない場合でもJSONを解読する必要があります。まずは、サーバーをアップグレードしてください。新しいクライアントは、JSONを要求しており、以前のサーバーからのプレースホルダなしの進捗情報は受け入れない。進捗通知の前に拒否された場合は HTTP ステータスと JSON 本文が維持されます。

### アシスタントのエラーを変換する

`agent.run()`の場合は、`turn.text`を表示する前に`turn.finishReason`を確認してください。失敗した場合、元の状態に戻り、既に行われた作業もそのまま続けられます。HTTPハンドラーは、対応するエラー応答を返し、セッションの保存をスキップします。欠落しているレビューは、`unavailable`です。却下された提案は、その努力を尽くした後、もはや無意味なものとなります。`exhausted`

既定のエラーには固定の `code` と英語の `message` が含まれます。クライアント側でこれらを翻訳するには `@agent-inside/core` から `AgentErrorCode` をインポートします。例えば、HTTP 429という表記は、`BudgetBusy`（予約待ちの状態）、`BudgetExceeded`（許可なし）、または`RateLimited`（リクエストの頻度）を意味することがあります。このアプリケーションは、自分の許容量が再設定される時を知っている。

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

進捗があった後、SSE `error`イベントには、さらに数字の`status`が付いたJSONのオブジェクトが含まれています。これは、以前の「ステータスのみを表示する」というイベントの代わりとなります。カスタムなレスポンスボディや、投げられる診断情報は、決してストリームにコピーされることはありません。エネルギーが尽きた場合のデフォルト値は422 (`Exhausted`)です。モデルが利用できない場合は503 (`Unavailable`)となります。キャンセルされた場合は499 (`Cancelled`)となります。これらのコードは、実行時に発生する障害を対処するためのものです。認証やボディの制限は、依然としてホスト側で行われます。
