---
title: "カスタムリクエストと画面操作の提案"
sourceRevision: dc60ec9b1a3bf50e259d042d0abb5cfda9cc19a1841a1d75e9c82477c47a250c
---

「フォームに 4 人と入力して」と言われたら、予約画面を開いたまま人数欄に 4 人と入力します。利用者は人数を変更することも、保存せずに画面を離れることもできます。

このパスを使用する場合、アプリでは、可視化されるコントロールに対して有効な提案が必要となります。Coreは、いくつかのコントロールやフィールドを提案しています。このアプリが、そのページの所有権、可視性、権限、ローカライズ、確認、および提出の処理を管理しています。シンプルな会話や、構造化されたテキストによる返信には、どんな画面設定も必要ありません。

`tool({ kind: ToolKind.Proposal, description, inputSchema })`を使用すると、ハンドラーがない提案ができます。提案されたフォームの値は、書くことを許可しません。[確定した行動](confirmation.md)の場合は、そのIDが変更されるたびに、中断の概要や変更内容、警告情報を再度表示します。承認ボタンを、モデルによって生成されるコントロールとは別に配置してください。

[在庫画面](../../examples/typescript/screen.mjs)から始めて、再使用可能な権限付与されたMCPの読み取り機能を利用しましょう。[共有される小切手の例](tools.md#define-tools-that-share-a-scope)を`assistant.handle(request)`と一緒に使ってください。`prepare`のコールバックは、入力の検証やレート制限が完了した後に実行されます。その結果を信頼できる設定から生成し、決してそのリクエストをその中に広げないようにしてください。

もし、ミドルウェアがすでに現在のショップを読み込んでいる場合は、そのショップを`{ context }`として`run(input, { context })`、`handle(request, { context })`、またはサーバー側の`plan(input, { context })`に渡してください。ハンドラーは、`prepare(input, context)`または`prepare(input, question, context)`を呼び出し、その結果を記録します。最後の論拠は、`null`を省略した場合のことです。リクエストボディ内のフィールドには、それを記載することはできません。

このターンにおいて、アプリが持つ既存のチェックを、`enabled`、ガード、およびルックアップと共有するための、承認されたコンテキストを返します。例えば、スタッフ専用の画面では、このコールバックを使用することができます。

```ts
prepare({ message }, context) {
  if (!context || !canViewStock(context)) return new Response(null, { status: 403 });
  return { message, context };
}
```

依然として、`prepare`内にサービスをロードすることができます。`facts`では、公開されているルーティングヒントのみを返すようにしてください。非公開コンテキストをモデルが参照できるフィールドにコピーしてはいけません。

モデルの呼び出しが不要な答えを得るために、`@agent-inside/core`から`immediateReply`をインポートし、`prepare`から`immediateReply(data)`を返してください。クライアントが必要とする公開応答のフィールドを渡します。ハンドラーは、JSONを送信し、`meta.threadId`を`null`に設定し、トークンは0に設定します。たとえクライアントが進捗状況のストリームを受け入れていてもです。raw `Response`は、4xxや5xxのエラー用として予約されています。

- `prepare`は、ツール用のプライベートな`context`を返します。`context: null`を戻すと、登録されているすべてのツールマップが無効になります。選択されたレコードがない場合でも、読み取り専用のレンダラーを提供するために、`presentation(input, context)`から別の読み取りツールマップを返してください。これらのツールは、共有されたガードの外で実行され、自動的にプライベートなコンテキストを受け取ることはありません。閉鎖時に、許可されたデータのみを使用してください。ポータブル端末では、`await progress?.('inventory')`を`execute(args, { context, progress })`の中に含めることで、表示可能な進捗状況を報告できます。
- `facts`には、公開されているルーティングヒントが含まれています。最初の処理でも、`selection: { kind: "invoice" }`を使って選択されたレコードを指定できます。実行時には、フィールド名から選択肢を推測することはありません。
- Set `timeZone` を、カレンダーを考慮したリクエストに対して一度だけ実行してください。`prepare`において、信頼できる`calendar.today`または`calendar.timeZone`が存在する場合、その時のデフォルトの設定は無効になります。ツールやモデルの入力値は、同じ日付を基準としています。`today`と`timeZone`をデータから除外し、デフォルトの値をそのまま使用してください。
- `sharedData`で行われるすべての検索に必要な公開証拠を提供してください。この分類器は、依然として、ルーティングに関する情報のみを受け取っています。`data`を含まないルックでは、完全なターン入力が引き継がれます。集合`lookup.data`を設定することで、そのフィールドや共有された証拠に限定されます。共有する証拠については、`data: {}`を使用してください。明示的なフィールドの設定が、共有されているデフォルトの設定よりも優先されます。
- 直接読み取りによって、`readInstructions`が引き継がれます。そして、その結果、ターン内の`instructions`に戻ります。`instructions: { append: 'Preserve quantities in their original units.' }`を使って、ルールを追加してください。この文字列によって、その読み取り対象のドメインに関する指示が置き換えられます。
- [タグ付けされたテキストの内容](context.md)の場合は、`transcript: format`を設定してください。そして、イベントが安全に共有可能な場合は、`prepare(input, question) { return { context: authorizedServices, data: { events: question.events } } }`を使用してください。Core がメッセージと履歴を提供します。
- `history`を手動で提供する場合は、承認された対話の最後に、最新のユーザーメッセージを含めてください。ロールやコンテンツのみが、分類器やモデルに届きます。ツールハンドラーは、検証された入力値やホストのコンテキストを受け取ります。より広い会話からの記憶を除外するには `isolated: true` を使います。設定されていれば、検証済みの制御情報、メモリ、観測 ID をランタイムが使います。再度、提案を提出することを許可します。
- `canRead`のフラグを持つ店舗には、`policies: { stock: { enabled: ctx => ctx.canRead, progress: 'inventory' } }`を追加してください。不明なポリシーキーで登録が失敗しました。`onToolError`で許可の取得に失敗しています。
- デフォルトでは、Jevは直接、スクリーンリーディングを選択できます。制限された検索の場合は、`policies: { stock: { lookup: { key: 'inventory' } } }`を使用してください。利用可能なプライマリエントリは、その説明を提供し、検索機能を有効にします。関連するツールでは、`topic: 'inventory'`を宣言することができます。、プライマリな機能が無効になっている場合には、ルックオンリーモードでの使用も禁止にしておきましょう。`routing: 'reference'`を参照する必要がある場合、再試行を行っても、分類が不完全な場合には、その参照資料は除外されます。独立したプライマリツールには、それぞれ異なるキーを割り当ててください。複数のアクティブなグループがある場合、Jevの場合は1つのキーを選択し、`other`の場合は1つのキーを選択します。各グループは、自分たちのデータや指示、そして仲間を保持しています。
- タグ付けされたトランスクリプトの場合、すべてのタグ付けされたUIイベントが、すべてのモデルに安全に送信できる場合にのみ、`shareEvents: true`を有効にしてください。イベントの内容やターンのインデックスのみが含まれています。カスタムリーダーのメタデータは、デフォルトではプライベートな状態になります。
- エージェントには、`instructions`と、もしあれば、より短い`readInstructions`も一度だけ渡されます。選択されたレコードには、すべての指示が引き継がれます。さらに、`selection.instructions`も含まれます。ペアトゥーンオーバーライドの設定が優先されます。
- デフォルトでは、確認のメッセージの書き方は、他の返信と同じです。
- `prepare`からローカライズされた`acknowledgement`を返し、生成せずに単独で感謝の言葉を返します。実行時には、`thanks`という制約が設定され、フォローアップのタスクを実行した後も、同じ応答が得られます。
- 残高が判明している場合はアシスタントに `budget: { limitTokens, usedTokens }` を設定するか、`prepare` から返します。アトミックな予約には `budget: { store, scope, period, limitTokens }` を使います。サーバーがこれらの値を提供しています。そのレストランアプリでは、1回の予約で、全ての注文を処理できます。
- 推論を行わずにルーティングを確認するには、サーバーテスト時に`assistant.plan(validatedInput)`を呼び出してください。このコードでは、アプリケーションのコールバック処理が実行されます。また、データベースからのデータの読み取りも含まれます。HTTPの検証やレート制限は省略されています。その計画は、秘密のままにしておきましょう。

## カタログを一度だけ登録する

ホストがMCPと共有できる読み取りオプションを選択してください。一度、権限を登録してから、共有される入力ガードを適用します。その後、同じデータを画面に表示するための形式を整えます。`previousCount`のような、画面上でのみ機能するツールは、画面マップ内に保持しておきます。

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, formatReply, formatToolError } from '@agent-inside/core';
import { guardReads } from '@agent-inside/core/tools';
import { screenReply } from '@agent-inside/core/structured';
import { createMcpServer } from '@agent-inside/mcp';

const shared = guardReads(shopGuard, createToolCatalog({
  inventory: { tool: inventory, permissions: ['inventory.read'] },
}));
const agent = createAgent({
  model: provider,
  tools: {
    inventory: formatReply(shared.inventory, value =>
      screenReply(typeof value === 'string' ? value : value.sku + ' has ' + value.count + ' bottles left.')),
    previousCount,
  },
  request: {
    schema, prepare,
    policies: { previousCount: { enabled: ctx => !!ctx.previous } },
    onToolError: formatToolError<Services, Reply>({ inventory: ledgerError }),
  },
});
const mcp = createMcpServer({ name: 'shop', version: '1', tools: shared, auth });
```

`{ sku: 'red', count: 12 }` を返す読み取りの場合、MCP はその 2 つのフィールドを受け取ります。チャットでは、「赤色のボトルが12本残っている」と表示されます。フォーマッターは、他のモデル呼び出しなしで実行されます。チャットフォーマッターがそれらのフィールドを無視しても、プライベートなフィールドは読み取り結果から除外しておくべきです。

認証されたMCPの場合は、許可されたツールを使用し、チャットリクエストの`prepare`の結果に、現在の許可情報を記載してください。共有された入力チェックには、`guardReads`を使用してください。`enabled`は、チャット専用のエントリーにのみ使用してください。レンダラー、進行状況、ルーティング、そして`onToolError`は、チャットにのみ適用されます。MCPアダプターは、同じガード処理を経た後に、元のポータブル結果を受け取ります。共有することが安全かどうかを確認してください。

ツールの名前を含む地図を`formatToolError`に渡してください。各値は、`(error, context)`を受け取る返答関数であるか、または`{ when, report, message }`を持つポリシーです。ハンドラを持たないツールの場合、エラーが発生してしまいます。同期の`when(error)`が真を返す場合のみ、フォールバックが有効になります。Coreは、オプションの`report(error, context)`を1回呼び出し、`message(context)`をフォーマットします。たとえ報告が失敗した場合でもです。認証に失敗した場合、その状態をそのままにしておきましょう。例外の詳細をモデルに送信しないようにしてください。

カードやボタンについては、[型付きデータ](structured.md)を返し、アプリ内でそれをレンダリングします。クライアントに送信する前に、公開されているフィールドを選択し、サーバー上でリンクの権限を設定してください。

## チャットの回答を公開せずに読み取りを共有する

確定的なテキストの場合は、`formatReply`でパーソナルコンピュータ用の読み取り形式に変換してください。また、レビュー済みのモデル案の場合は、`draftReply`で変換してください。`@agent-inside/core/tools`から`guardReads`を使用して、すべてのパス上で共有されるフィールドを確認してください。ガードは、認証されたコンテキストを受け取ります。操作にはその操作自身の引数だけが渡されます。その結果得られたカタログを、MCPに渡してください。`@agent-inside/core`から`formatReply`を使用して、チャット内でその結果を表示します。

```ts
const shared = guardReads({
  fields: { shop: z.string() },
  check: ({ shop }, context: Shop) => shop === context.name ? undefined : 'Select this shop first.',
}, { stock });

const chat = {
  stock: formatReply(shared.stock, result =>
    screenReply(typeof result === 'string' ? result : String(result.quantity))),
};
```

ガードの説明は、直接チャットの返信に表示されます。許可される結果は、フォーマッターを通過します。空のフィールドがあり、提案されるアクションがないメッセージの場合は、`@agent-inside/core/structured`から`screenReply`を使用してください。`stepSchema`を使用し、`screenStep`のスキーマを使って、メッセージの長さの制限を引き継ぐことができます。`createToolCatalog`でアクセス許可を宣言し、各リクエストに対する現在のアクセス権を認可してください。チャットのルーティングは、デフォルトでは直接行われますが、`reference`や`model`によって変更されることもあります。また、`enabled`はチャット内でのディスカバリーの管理を行います。`context: null`に戻して、範囲指定された操作を除外し、チェックポイントのメモリもデフォルトで削除します。提供されている対話内容は、引き続き表示されます。提出する前に、承認された範囲内でフィルタリングを行ってください。

## カスタムリクエスト

`@agent-inside/core/context/schema`のエントリでは、観測インデックスに対して`readTurn`の情報が、また、有界な1ベースの位置に対しては`choiceSelections(fields, { groups, items })`の情報が提供されています。元の承認された提案に反して、それらを解決してください。`resolveChoices`を使用してください。暦日単位で日付を進めるには `@agent-inside/core/tools` の `nextCalendarDay` を使います。このアプリケーションが、開店日を決定します。

ルートエントリから、`createAgent({ model, tools })`をテキストや管理されているスレッドのために使用してください。独自の承認されたテキストを持つアプリケーションの場合は、`request: { schema, prepare, transcript }`を`createAgent`に置き換えます。Coreは、デフォルトで`screenReply`を使用します。応答に追加のフィールドが必要な場合は、`reply`を供給してください。このモードでは、構造化されたプロバイダーが使用されます。このサービスは、タイプ化されたリクエストオブジェクトを受け取ります。また、ホストが認証や履歴の管理を行います。このモードでは、`auth`を指定しないでください。また、サーバー側のスレッドのストレージや、持続的な実行も行わないでください。

```ts
const turn = await agent.run({ message: 'How much stock is left?' });
if (turn instanceof Response) return turn;
if (turn.finishReason === 'completed') console.log(turn.output);
return turn.toResponse();
```

検証や承認、またはホストが、推論を行う前に応答を返すことができます。JSONまたはSSEの配達の場合は、`agent.handle(request)`を使用してください。どちらの方法も、同じ入力値を使用し、同じ承認済みのツールや予算、そして確認された回答を利用しています。制御がない場合、UIの設定は不要です。

## 任意の制御項目

`reply`の第二の論拠には、有効な提案や明確化された選択肢が含まれています。もしアプリがそれらのフィールドを表示する場合は、そのフィールドを保持しておきましょう。このコールバックは、読み取りによって返されるプレーンテキストをも処理します。ただし、2番目の引数は省略されます。

```ts
reply: (message, details) => ({ message, fields: [], action: null, ...details }),
```


可視的な制御装置を、一意な非負の整数ID、および`kind`(`input`, `open`, `press`, `manual`)、そしてモデルに安全なラベルと共に提供する。これにより、回答や明確化、ブロッカー機能が追加されます。また、適用される場合には、`choose_control`や`fill_form`も含まれます。このモデルは、1つのアクションを提案することもできますし、異なる入力値に対して異なる修正を加えることもできます。UIは、提案内容を確認し、提出時に必要な承認を行います。`@agent-inside/core/context/schema`から得られる`screenStep()`のスキーマは、返信の形態を説明しています。

`configure`は、早期のHTTPレスポンスを返すことがあります。サーバーが選択したオプションや、許可されたツールのみをプランに含めるようにしてください。このハンドラーは、`assistant.handle`と同じように、`stream`、`defer`、`errorStatus`という配達オプションを受け入れます。

## レストランアプリでの構造化された応答

[構造化された例](../../examples/typescript/structured.ts)をZodの4と組み合わせて、直接輸送してください。この構造化されたエントリには、AI SDKは含まれていません。また、Workersのバインディングも必要ありません。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';

const lookup = tool({
  kind: ToolKind.Read,
  description: 'Look up stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }) => ({ sku, count: await readStock(sku) }),
});

const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: { lookup },
  instructions: 'Check inventory using the requested SKU and report the exact count.',
});
const { reply, usage } = await assistant.run('How many bottles of R12 are left?');
```

この読み方は、体系的な回答を提供するための証拠となります。UIが特定の形式で表示される必要がある場合には、ホスト上でアプリケーション固有の形式を保持しておきます。

そのレストランのアプリには、スタッフの業務フローに関するポリシーが追加されています。

- **直接の読み取り。** 副作用のない検索には `directReads: { tools: authorizedReads }` を設定します。実行時には、名前や説明から1つの「`read`」という質問が生成され、その質問は難易度に応じてバッチ処理されます。自信を持って行う選択肢（デフォルト値：0.8）は、明示的なルートよりも優先されます。もし、レビューでそのモデルが拒否された場合、次に選ぶモデルは、再び読み取りリスト内から選ぶしかありません。不確かな選択肢は、明確なルートやデフォルトのツールを通じて実行されてしまいます。このオプションを使用する場合、`other`を予備として保留し、最上位レベルの`required`は省略してください。
- **選択。** `classification.questions`は、難易度チェックと共に移動します。この場合、`classification.minimumConfidence`という値は、その決定において欠落している情報や信頼性が低い情報を無視するために使用されます。例えば、`{ read: 0.8 }`の場合も同様です。`when`に含まれるすべてのエントリに一致する最初のルートは、そのルートが提供するツールや、必要とされるオプションのツールを提供します。これにより、指示や再試行の手順、そしてデータを無視することができます。欠落している、または不明な決定については、デフォルトのツールが使用されます。各セットには、許可されたツールのみを提供します。既存の`prepare` APIは、カスタムクエリのために引き続き利用可能です。
- **対話。** `/context` の `renderDialogue` は、まとめたターンをメッセージに変換し、根拠を示すために元のインデックスを保持します。現在の質問を含む完全な対話を記述してください。また、単一の質問の場合は、その質問のみを記述しても構いません。Jevは、`state.dialogue`内で、最大6つの前のプロジェクトメッセージを受け取ることができます。`classification.context.dialogue`を使って、このプロジェクションを無効にできます。
- **進捗。** `onProgress`は、解釈と起草の作業を行っています。「`presentation: true`」とマークされた機能やツールは、選択した内容に対する回答の段階を示しています。進歩をもたらすのは、実際に活動している分岐のみです。
- **予算。**はオプションです。`budget.reserve(estimatedTokens)`は、どのモデル呼び出しの前にも実行されます。この推定では、最も長い初期ルートと`budget.maxOutputTokens`を使用しています。`{ reply }`を戻して、衰退させるか、または`{ settle }`を選んで、受け入れるかどうかを決める必要があります。実行時、成功した場合、キャンセルされた場合、またはエラーが発生した場合に、`settle(usage)`を1回呼び出します。ホストが、アカウントの設定や使用可能な容量、ストレージの量、そして拒否応答の方法を決定します。

[クライアント](context.md#encrypted-history-with-cursor-pagination)は、スクロールの有無にかかわらず、認可されたメッセージを解読することができます。クエスト中には、1つの質問ごとに最大2ページ分の情報を読み込むことができます。欠落している接頭辞があると、新しいチェックポイントが作成されるのが妨げられます。その接頭辞が復元されるまで、新しいチェックポイントは作成されません。レストランアプリでは、モデルに開示できるテキストを抽出し、注文の根拠は別に保持します。イベントが選択されている場合には一般のメモリを使いません。チェックポイントは次の暗号化された応答に含めて送信します。サーバーでは、不透明なエンベロープを保存しています。

## 独自の HTTP 通信方式を使う

XHRや、認証機能を持つ他の通信方式を使用する場合は、アプリケーションのペイロードスキーマを `@agent-inside/core/client` から `createReplyDecoder({ replySchema, onProgress })` に渡してください。`isEventStream(contentType)`を使って復号化のパスを選び、HTTP回の失敗があった場合は`AgentClientError.fromResponse(status, body)`を使用します。JSONの代わりに`await decoder.finish(jsonText)`を使用してください。SSEでは、`decoder.cumulative(textSoFar)`に進捗状況を報告し、`await decoder.finish()`では終了時にその結果を報告します。クライアントは、非同期処理を含む、標準スキーマの検証を待っています。クライアントのスキーマには、JSON Schemaコンバーターは必要ありません。`data`に記載されている、検証済みの結果を確認してください。また、`meta`に記載されている、別途検証された使用料金やチェックポイントについても確認してください。トランザクション型のクォーターポストは、`@agent-inside/core/structured`から`mergeOutcomes`および`Outcomes`型のデータをインポートすることができます。


## 選択したレコードに基づいて回答する

アプリでは、最初のモデル決定を行う前に、読み込み処理が必要になることがあります。`prepare(input)`内で、ユーザーを認証し、プライベートサービスコンテキストを使用して選択結果を返します。

```ts
return {
  message: input.message,
  context: { invoices },
  selection: {
    kind: 'invoice',
    async load({ invoices }) {
      const row = await invoices.findVisible(input.id);
      return row && { invoice: { dueDate: row.dueDate, total: row.total } };
    },
  },
};
```

Coreは、各プランごとに1回だけレコードを読み込みます。欠落しているコンテキストや、定義されていない結果があるため、リクエストがHTTP 403エラーで中止されます。「ロードされたセレクション」は、承認された対話内容を保持しつつ、より広範な記憶情報もデフォルトで表示されます。この分類器は、公開型の値として`selectedRecord`を受け取ります。モデルの入力には、`load`から返されるフィールドが含まれます。生のデータベース行を返すことは絶対にしないでください。また、選択肢を認証の判断基準としても使用しないでください。

オプションとして読み取る場合は、主要なツールポリシー内の`lookup.facts`に公開されているヒントを記述してください。Core 該当するツールについてのみ、それらをリクエストの事実と統合します。重複したキーは拒否されます。

### 進捗と直接読み取りの移行

普通の画面から`routing: 'direct'`を削除します。有効にして、許可を得た場合、彼らはすでに直接選択に参加しています。`reference`または`model`のオーバーライドは、選択を制限する場所に残しておきましょう。

`answerTools`を返信プランから除外してください。内蔵されている返信機能、プレゼンテーション機能、および証拠の草案機能により、回答の進捗状況が自動的に報告されます。単に「カスタム名」というだけでは、もはや何かを表すことはできない。カスタムのステータステキストを設定するには、ツールの進捗状況を返すコールバック関数を使用してください。「証拠を提示する」という操作を行うことで、どのツールが検索対象となるかが変わります。ですから、レンダーモード用のフラグを保持しておく必要があります。
