---
title: "会話"
sourceRevision: ede6a13742be877dbc07755befc5666e8dd1647e22d347124bedb609bba4c19b
---

[最初の空席検索](README.md#ask-about-a-table)の後なら、「6 人なら？」という質問も意味が通じます。HTTP リクエストが別々に届いても、これらのターンを同じ会話にまとめてください。

### スレッドを続ける

CLIでは、ハンドルを使用するか、サーバーセッション内でIDのみを保持するようにしてください。どちらのルートも、同じ実行キューと履歴を使用しています。独立した`agent.run(message)`は、新しいスレッドを作成し、そのスレッドのIDを返します。

```js
const thread = agent.startThread();
const first = await thread.run('A table for four tonight?');
if (first.finishReason === 'completed') {
  const resumed = agent.resumeThread(first.threadId);
  await resumed.run('For six?');
  await agent.run('And for five?', { threadId: first.threadId });
}
```

`storage.conversations`を設定する際には、認証されたプリンシパルや信頼できるスコープを指定してください。サーバー上で、`{ scope: [tenantId, userId] }`を共有して、ハンドルファクトリに渡すか、または直接`agent.run`に渡します。ハンドルは、他人に見られないようにしておきましょう。各ランで、現在の`context`、`allowedTools`、`budget`、`signal`をバインドしてください。不明なIDや、スコープが一致しない場合、推論の前に`thread_not_found`が返されます。[HTTP の例](http.md#share-one-agent)

### 会話を永続化する

デフォルトでは、エージェントは、最近100件だけのチャット履歴をメモリに保持しています。容量を変更するには、rootパッケージから`memoryThreadStore`をインポートし、`storage: { conversations: memoryThreadStore(500) }`を設定してください。これにより、チャットの回数が制限されますが、バイト数や請求に関する制限はありません。再起動を行うことで、ローカルでの履歴がクリアされます。破棄済みの ID には、推論を開始する前に `thread_not_found` が返ります。

持続性の集合を、`storage.conversations`から`ThreadStore`に設定します。そして、`load(key)`と`save(key, snapshot)`を加えます。キーを不透明なものとして扱い、チェックポイントを含む不透明な文字列をそのまま保持します。Runsは、同じストアオブジェクトを共有し、キーをシリアル化しています。これは、1つのアイソレート内で行われています。すべてのワーカーにおいて、同じバックエンドストアを共有するすべてのインスタンスで`ThreadStore.withLock`を実装してください。たとえば、キー単位の排他ロックを提供するサービスを使ったストアでは、そのサービスに処理を委任できます。

```ts
const conversations: ThreadStore = {
  load: (key) => db.load(key),
  save: (key, snapshot) => db.save(key, snapshot),
  withLock: (key, work) => locks.exclusive(key, work),
};
```

`@agent-inside/core/testing`のコンフォーマンスヘルパーを使って、カスタムの`ThreadStore`や`BudgetStore`を確認してください。

```ts
import { testThreadStore, testBudgetStore } from '@agent-inside/core/testing';

await testThreadStore(() => createMyThreadStore(), { requireLock: true });
await testBudgetStore(() => createMyBudgetStore());
```

独立したテスト用のストアを使用してください。これらのチェックは、合成されたレコードを作成し、1つのストアインスタンスを実行します。ワーカー間での連携は別途テストします。実行可能なSQLiteの例や、PostgreSQL、CloudflareD1、Redisの永続性オプションについては、[保存方法の例](store-recipes.md)を参照してください。

オプションのロック機能は、データの読み込み、推論処理、ツールの呼び出し、そしてデータの保存に関する処理を保護するものです。不透明な鍵全体を使用してください。コールバックが解決するまで、排他的な状態を維持します。そして、失敗した場合でも、結果を返し、リソースを解放します。長期契約を通じて、リース契約を更新します。競合後にデータベースがコールバックを再試行しないようにしてください。おそらく、すでに別のサービスに送信されているかもしれません。共有ロックがない場合、異なるワーカーが互いの更新内容を上書きし合う可能性があります。保持ポリシーはストアで適用してください。

ローカル環境で再起動を試してみてください。このファイルをパッケージディレクトリ内の`resume.mjs`という名前で保存し、[オフラインのセットアップ](../../README.md#try-it-offline)の後に`node resume.mjs`を実行してください。これにより、プライベートな一時的なディレクトリが作成されます。デモが終了した後、そのディレクトリも削除されます。

```js
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { fileThreads } from './examples/typescript/file-threads.mjs';
import { tools } from './examples/typescript/support/inventory.mjs';
import { localProvider as provider } from './examples/typescript/support/local-provider.mjs';

const dir = await mkdtemp(join(tmpdir(), 'stock-'));
async function connect() {
  return createAgent({ model: aiSdk(provider), tools, storage: { conversations: await fileThreads(dir) } });
}
try {
  const first = await (await connect()).run('red', { scope: ['local'] });
  const restarted = await connect();
  const next = await restarted.run('blue', { scope: ['local'], threadId: first.threadId });
  console.log(next.finishReason, next.threadId === first.threadId);
} finally {
  await rm(dir, { recursive: true, force: true });
}
```

`completed true` が返ります。[Node.js のファイルストア](../../examples/typescript/file-threads.mjs) では書き込み元を 1 つに絞り、バージョン付きのスナップショット文字列を使ってファイルをアトミックに置き換えます。これは、平文を保存するためのものです。生産のための管理、データの保持、保存されているデータの保護、そして、さまざまなプロセス間でのデータの同期処理が必要です。Persist [使用量](usage.md) を別々に実行します。

### アクションと既存のツール

[SDK件のハンドラーを移行します。](tool-migration.md)をCoreのビルダーに送ります。人間の承認のために、[長続きする会話](confirmation.md)を使用してください。この承認は、表示されている操作の内容にのみ適用されます。

もし、そのレストランが、スタッフがボトルを予約できるようにしているとします。既存の`model`から始めてください。また、`stock`の読み取り機能や、サインインしたユーザーのためのインベントリサービスも利用できます。`@agent-inside/core` から `createAgent`、`tool`、`ToolKind` を、`zod` から `z` をインポートします。`stock`の横に`reserve`を追加してください。キーは、そのツールの名前を提供します。`ToolKind.Read`、`ToolKind.Proposal`、`ToolKind.Action`の値は、`'read'`、`'proposal'`、`'action'`と同じです。実行ハンドラーを使用せずに、`ToolKind.Proposal`を使って草案を作成してください。チャットの返信は`Proposal prepared. No action taken.`です。書き込みの場合は、正確な引数を使って、認証された確認結果を確認してください。ホストは、認証権限や受信日の有効期限、そして同値性を持っています。

```js
const reserve = tool({
  kind: ToolKind.Action,
  description: 'Reserve bottles',
  inputSchema: z.strictObject({ sku: z.string(), quantity: z.number().int().positive() }),
  outputSchema: z.object({ quantity: z.int().nonnegative() }),
  approval: 'required',
  async preview({ sku, quantity }) {
    const stock = await inventory.find(user, sku);
    if (!stock || quantity > stock.available) throw new Error('Insufficient stock');
    return {
      revision: stock.version,
      summary: `Reserve ${quantity} bottles of ${sku}?`,
      changes: { available: { before: stock.available, after: stock.available - quantity } },
    };
  },
  execute: (args, { idempotencyKey, expectedVersion }) =>
    inventory.reserveOnce(user, args, { idempotencyKey, expectedVersion }),
  toModelOutput: result => ({ quantity: result.quantity }),
  reply: result => `Reserved. ${result.quantity} bottles remain.`,
});
const agent = createAgent({ model, tools: { stock, reserve } });
```

アクションを実行すると、そのターンが終了します。`execute`が成功した後、実行時エンジニアリングは`Action completed.`を返すか、または`reply(result)`から得られた文字列を返します。このテキストにおいては、公開されているデータのみを選択してください。どのモデル呼び出しも、Actionに従って行われるわけではありません。

上の例では、[ロック機能を使って、割り込みを有効にする](confirmation.md)が来るまで`Confirmation required. No action taken.`が返されます。承認が得られた後、実行時には、書き込みを行う前に再びプレビューが行われます。タイプされた応答には、[構造化されたターミナルツール](structured.md)を使用してください。

`@agent-inside/core`から`tool`を使用して、アプリケーション用のツールを定義します。このアダプターは、SDKの承認が必要なローカルのSDKハンドラやプロバイダーツールを拒否します。

同時に読み取りが行われる場合、それぞれ別の値を返す必要があります。もし、非同期ハンドラーが変更可能なバッファを再利用する場合は、その内容をコピーしてから処理を行う必要があります。別のハンドラが、実行時に結果を受け取る前に、そのバッファを上書きすることがあります。並行モデルでの読み取りの場合、どちらか一方の読み取りが非同期である場合、Coreは同じトップレベル結果オブジェクトの再利用を拒否します。このチェックでは、共有されているネストされたバッファは検出できません。それらも同じようにコピーしてください。例えば、解決する前に`return structuredClone(buffer)`を付けるようにです。

読み取りから、単純なJSONを返します。モデルからのフィードバックや保存された履歴データには、日付がUTC形式のISO文字列として記録されています。カスタムの`toJSON`メソッドを持つプロジェクトオブジェクトは、自分で公開フィールドとして設定してください。AI SDKアダプター上の公開リーダーは、`retain`から`undefined`を返すことができます。これにより、その呼び出しやその結果は、将来の履歴から省略されることになります。これにより、結果は依然として現在のモデルに基づいて算出されます。また、別のホストに関する情報も保持されます。

### 会話の結果

`run`は、`RunResult`に変換されます。エージェントとスレッドの両方が、進捗状況のイベントを報告するために、`runStreamed`を利用しています。最後のイベントとその結果は、同じ展開を迎えることになります。これらのイベントは、トークンデルタを記述しているのではなく、実行の様子を記述しているのです。

```js
const { events, result } = thread.runStreamed('Check again');
for await (const event of events) console.log(event.type);
const turn = await result;
if (turn.finishReason === 'completed') console.log(turn.text);
else console.error(turn.errorCode, turn.text);
```

`text`は、答えであるか、あるいは英語で表されるエラーメッセージです。履歴が進むのはターンが完了した場合だけです。答えを表示する前に、`finishReason`を確認してください。無効な設定が発生する可能性があります。この実行においては、`usage.totalTokens`、`usage.cost`、`usage.calls`を確認してください。また、`budget`はアカウントの残高を、`trace`はモデルの選択やツールの呼び出しを確認するためのものです。`toResponse()`を、クライアントJSONのために使用してください。タイプされたターミナルツールや、スクリーンストリーミングに関する情報については、[構造化された応答](screen.md#structured-replies-in-the-restaurant-app)を参照してください。
