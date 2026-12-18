---
title: "スコープを共有するツールの定義"
sourceRevision: 4892036d0fdfeaa8c992d11a83de69583ac794308caf450fd9b9328c6473f843
---

## 空席を検索する

このリクエストでは、利用者がアクセスできる店舗を使用します。モデルは人数を指定します。どのレストランに問い合わせるかはアプリが決めます。引数は`inputSchema`で、公開される結果は`outputSchema`で定義されます。ここでは、呼び出し側が正しいゲスト数を提供し、その結果として、何時ごとにゲストが来るかのリストが得られます。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  kind: ToolKind.Read,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});
```

`tools: { tables }` を `createAgent` に渡すか、[同じ検索を MCP で提供します](mcp.md)。共有サーバーの場合、各リクエストにおいて、認証された呼び出し元からその場所を特定する必要があります。呼び出し元が表示される回数のみを返します。

もし、その関数に引数がない場合は、`inputSchema`を省略してください。Coreは、空のオブジェクトスキーマを提供し、関数を呼び出す前に、余分な引数を拒否します。この検索には、スキーマライブラリは必要ありません。

```ts
import { ToolKind, tool } from '@agent-inside/core';

const listGroups = tool({
  kind: ToolKind.Read,
  description: 'List accessible groups.',
  execute: () => getGroups(),
});
```

## 利用できる場合にのみツールを提供する

一度だけ、そのツールを作成してしまいましょう。各リクエストごとに、現在のメンバー情報と会場情報を一度だけ読み込み、ホストのコンテキストに渡します。チャットとMCPは、同じマップからコンテキストを推測しているようです。

```ts
import { ToolKind, tool, type Tools } from '@agent-inside/core';
import { z } from 'zod';

type Context = { canViewTables: boolean; venue: Venue };

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    enabled: ({ canViewTables }) => canViewTables,
    execute: ({ guests }, { context }) => context.venue.findTables(guests),
  }),
} satisfies Tools<Context>;
```

アプリケーションの`Venue`タイプを使用してください。両方のコンストラクタに`tools`を渡します。手動でのアクセスには、`agent.run(message, { context })`と`mcp.handle(request, { context, allowedTools: ['tables'] })`を使用してください。認証を行うことで、既存のアクセスポリシーを通じて、サプライコンテキストを提供することができます。

通常の動作を行う場合は{Omit`enabled`}を省略し、ツールを無効にする場合は`false`を使用してください。同期型の述語は、複数回実行されることがあります。I/Oや副作用のない状態を保つことが大切です。無効なツールは、モデルやMCPリストから隠され、直接の呼び出しも禁止されます。サービス内で、認証や対象の確認を行ってください。利用可能な状態は、アクセスを限定的にするだけです。

[手動での承認](http.md#per-user-tool-permissions)を使用すると、`enabled`だけを変更することで、会話中の以前のツールの結果が変わります。アクセスが変更された場合は、`allowedTools`を更新し、古いトランスクリプトを非表示にして、新しいスレッドを開始します。もし、同じツールを使って異なるレコードを表示する場合は、`scope`にあるパーミッションのバージョンも変更する必要があります。認証付きエージェントは有効なツールのリストごとに履歴を分けます。

[独自の画面](screen.md)の場合は、同じホストコンテキストを`prepare`にも渡してください。返答用のプランとして、`run`や`handle`に呼び出される各回の際に、同じ`context`を送信してください。履歴の範囲を同じ認可済みユーザーに限定します。分類や生成を行う前に、そのデータの利用可能性が確認されます。

## 変更内容を確認する

利用者が「4 人ならいくら？」と尋ねます。予約サービスは、2 人で 11,500 円から 8,000 円増えて、4 人で 19,500 円という見積もりを返します。サーバー上で、ゲストが選択した予約に対して、既存の`BookingService`を`context.booking`に置き換えてください。その `quote` メソッドは現在の予約を読み、何も保存せずに新しい合計金額を計算します。

```ts
import { ToolKind, tool, createToolCatalog, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  approval: 'required',
  async preview({ guests }, { context }: BookingContext) {
    const { revision, date, current, totalJPY } = await context.booking.quote(guests);
    return {
      revision, summary: `Change the booking for ${date}?`,
      changes: {
        guests: { before: current.guests, after: guests },
        totalJPY: { before: current.totalJPY, after: totalJPY },
      },
    };
  },
  execute({ guests }, { context, expectedVersion, idempotencyKey }) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing approval data');
    return context.booking.change(guests, { expectedVersion, idempotencyKey });
  },
  toModelOutput: receipt => ({ guests: receipt.guests, totalJPY: receipt.totalJPY }),
});

const bookingTools = createToolCatalog({
  update: {
    tool: updateBooking,
    permissions: ['booking.change'],
    preview: { permissions: ['booking.view'] },
  },
});
```

`bookingTools`を`tools`のように、あなたの[認証ポリシー](../../sdk/typescript/auth/README.md#in-app-conversations)で処理してください。「3 人に変更して」と言われたら、[確認のために一時停止](confirmation.md)し、返された変更内容を表示します。その改訂内容を、予約情報や提示された価格と関連付けてください。承認された後、`booking.change`は再びアクセスを確認し、変更内容を確認した上で、同じトランザクション内で、idempotencyキーを1回だけ使用して変更を適用する必要があります。サービスは確定した人数と合計金額（円）を返します。出力の検証には処理結果からこの 2 つのフィールドだけを抽出します。

再利用可能なエントリーでは、`@agent-inside/core` の `satisfies ToolRegistration` を使うと、推論したプレビュー名を保持したまま両方の権限を確認できます。インラインエントリには、何の注釈も必要ありません。

アクションに関するコールバックは、その効果を計算します。カタログの`preview`ポリシーでは、`preview_update`という名前の読み取りが記載されています。承認状況を非公開にするため、そのポリシーを省略してください。名前が重複すると登録に失敗します。スコープ付きのカタログでは、読み取り対象に対して独自のスコープを設定し、共有された`authorize`コールバック内で、その対象の両方の名前を確認する必要があります。[プロジェクトへのアクセス](../../examples/typescript/access.mjs)を参照してください。

どちらの操作も利用可能なため、このフレームワークでは、明示的な変更を直接実行することができ、事前のプレビューは不要です。必要な確認は、その情報が明らかになった時に行われると記されています。単にその内容を読むだけでは、何か隠されたアクションを実行するよう促すものではありません。特別な設定は必要ありません。これらの説明が、選択の際の指針となります。彼らは、ユーザーの意図を正確に把握することができません。ホストが実行要求を確立するまで、直ちに何も書き込まないようにしてください。重要な変更は、承認を得た後に行うようにしてください。

カスタム名、独立した予測値、または`catalog.read`に渡されるデータの場合は、権限を登録する前に`quote: previewOf(updateBooking)`を取得してください。`@agent-inside/core/tools`から`previewOf`をインポートします。明示的なエイリアスには、それぞれ独立した説明があります。

この読み取り処理では、同じ入力検証や承認ポリシー、プレビュー機能が実行されます。その結果、要約や変更内容、および警告情報のみが返されます。どんな場合でも、承認を必要とする場合も含めて、何の処理も行われません。つまり、承認が任意の場合であっても同様です。これらの表示フィールドは、各受信者にとって公開のものとして扱われます。読むのが危険な箇所は、その部分を省略してください。ポリシーに対して、読み取り専用のサービスを提供し、プレビューを行います。コールバックはアプリのコードです。メール送信やカードへの課金といった副作用をライブラリ側で防ぐことはできません。

ターゲットとして`summary`を使用してください。決定に影響を与える事実を、`changes`に記入してください。各エントリには、`before`や`after`、またはその両方が含まれています。ネストされた値とは、締切日と、そのタイムゾーン、および料金を一緒に保持するものです。`warnings`を、保証できないような状況、例えば、配達が保証できない場合に使用します。未知の値は、ゼロとして扱うのではなく、省略しておきます。確定前に利用者が知っておくべき副作用をすべて含めます。

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

ホスト側で報告されている19,500円という金額と、実際の支出限度額を比較してみてください。たとえ、モデルが異なる数値を報告しているとしてもです。

## 組み込みの読み取り

Coreは、設定されたカレンダーを使用して、`z.iso.date()`のフィールド内の相対的な日付を自動的に処理します。日付を記入する必要はありません。取引日や閉店日は、アプリの業務規則によって決まります。

現在のリクエストに依存するデータについては、明示的にオプトインする必要があります。

```ts
import { currentSelection, previousRead } from '@agent-inside/core/tools';

type Context = { shop: string | null; counts: ReadonlyMap<number, { total: number }> };
const tools = {
  selectedShop: currentSelection((ctx: Context) => ctx.shop),
  explainCount: previousRead({
    description: 'Explain a count from a past reply.',
    history: (ctx: Context) => ctx.counts,
    project: row => row ? String(row.total) : 'Count unavailable.',
  }),
};
```

この要求に適合する観測結果のみを提供してください。不明な`readTurn`のインデックス、または明示的なnull値が`undefined`から`project`に渡されています。そのフィールドを省略すると、検証が失敗します。他のどのような変則も行われていない。これらは、許可なく行われる読み取り行為です。チャットでは、プライベートな情報は秘密にしておき、`createToolCatalog`を使って、認可が必要なツールを利用してください。

## 移植可能なツール

`@agent-inside/core`から`tool`との間で共有される操作を定義します。`bindTools`を`@agent-inside/core/tools`からインポートするのは、アダプターがそれらを直接呼び出す必要がある場合にのみです。このヘルパーエントリポイントによって、Zodがロードされます。`createAgent`と同じツールを使用してください。マップキーによって、その名前が表示されます。どちらも、同じスキーマと確認チェックを使用しています。

```ts
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { bindTools } from '@agent-inside/core/tools';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const inventory = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});

export const tools = { inventory };
export const operations = bindTools(tools);
```

[Agent Inside Auth](../../sdk/typescript/auth/README.md)については、下のスクリーン例のように、すべての保護されたツールを`createToolCatalog`として登録してください。リストに記載されているすべての権限が必要です。複数のツールが、それらを共有することができます。Plain `tool()`は、許可の申請を拒否します。Raw `bindTools` アダプターは、`operation.permits(permissions)`を使用してフィルタリングを行い、同じ`permissions`を`context`と共に`operation.execute`に渡すべきです。この操作は、確認、承認、または実行される前に、再度チェックされます。

Pass `tools` を直接 `createAgent({ model, tools })` または `createMcpServer({ name, version, tools })` に送ります。共有されるマップでは、エージェントが予約している名前である`other`、`ask_user`、`answer_question`、`explain_blocker`を避ける必要があります。MCP – ただし、地図だけは、これらの名前を予約していない。

`ToolContext<Services>`を使用して、各ハンドラーの依存関係を宣言してください。インベントリや価格設定処理機能を持つマップの場合、TypeScriptでは、実行コンテキスト上で両方のサービスが必要となります。また、`allowedTools`は、そのマップ内のキーに限定されます。どちらのパスも、Zodが変換を行う前の入力値を記述しており、各呼び出しごとにその入力値を一度だけ確認しています。厳格なモデルスキーマでは、明示的な値が必要な場合があります。一方、MCPのクライアントでは、デフォルト値を使用することができます。

モデル呼び出しの場合、`z.object()`は、Zodがそれらを除去する前に、宣言されていないフィールドを無効にしてしまいます。これには、ネストされたオブジェクトや配列内のフィールドも含まれます。重複するオブジェクトのバリエーションを表す場合は、`z.discriminatedUnion()`を使用し、その後に文字列表現や列挙型を指定します。通常の`z.union()`では、バリデータは、文字列の値であっても、それを強制したり、置き換えたりすることができます。もし、候補となるブランチが、与えられたフィールドを無視できる場合、その呼び出しは拒否されます。タグのないユニオンでは、解析結果にも入力フィールドを残す必要があります。たとえば、フォールバックで `[{ booking: "K8" }]` を `["current"]` に変換することはできません。フィールド名の変更はハンドラー内で行ってください。検証前にバッチが拒否され、タグのないユニオンにフィールドを確認できないオブジェクトや配列が含まれている場合、エージェントはユーザーに確認を求めます。意図的に開いておくオブジェクトには、`z.looseObject()`または`.catchall()`を使用してください。

もし、ある行動や提案に、何も明記されていないフィールドがある場合、エージェントはその点について明確に説明を求めることができます。ユーザーが新しい入力を提供するまで、そのフィールドを削除して、操作を再試行することはできません。宣言されたフィールドの値が正しくない場合や、検索結果が正しくない場合でも、そのままでは修正できません。

アダプターの作成者は、代わりに`operations`を使って、各操作の名前、`kind`、説明、JSON Schema、そして`parameters`と`execute(args, { context, abortSignal })`に記載されている情報にアクセスすることができます。無効な引数を渡した場合、ハンドラーが呼び出されず、`undefined`が返されます。実行オプションに`onInvalidArguments(fields)`を指定することで、このケースを、`undefined`を返すハンドラーと区別することができます。このコールバックには、宣言されている上位レベルのフィールド名のみが渡されます。また、オブジェクトレベルのエラーが発生した場合には、空の配列が渡されることもあります。行動によって、承認が得られます。[同じ出力ポリシーを使用する](conversations.md#actions-and-existing-tools)アダプターは、発信者を認証し、許可されたツールを自動的に選択する必要があります。StreamableHTTPの場合も、同じマップを[createMcpServer](../../sdk/typescript/mcp/README.md)に渡します。MCP アダプターはモデルの実行と使用量の計上を外部クライアントに任せます。

各ローカル操作を定義する際には、`@agent-inside/core`から`tool`を使用してください。AI SDKアダプターは、モデルの呼び出しやスキーマの変換を処理します。Core は提案された引数を検証し、実行はホストに任せます。書き込みには、[アクション](conversations.md#actions-and-existing-tools)を選んでください。

ウェブ検索などの、プロバイダーがホストするツールは、遠隔で実行することができます。呼び出し元が使用できる機能のみを、プロバイダーに送信してください。登録時に、SDKの承認要件を満たすことができないプロバイダーのツールが拒否されました。なぜなら、アプリがリモート実行の前にそのチェックを実行できなかったからです。

ルート`tool`は、JSONという入力スキーマも公開する標準スキーマバリアラーをサポートしています。ZodやAI SDKがなくても、正常に動作します。`@agent-inside/core/tools`からの`pageCursor`のエクスポートは、Zodオブジェクトで使用されるためのZodスキーマです。

## 移植可能なツールでの日付

エージェント上のセット`timeZone: 'Asia/Tokyo'`、またはサーバー上のセットMCPを設定してください。このツールでは、引き続き`z.iso.date()`を使用してください。発信者は、ISO日付として`today`、`yesterday`、`tomorrow`、`month_start`、`month_end`を送信することができます。また、`{ dayOfMonth: 31, direction: 'next' }`のような日付や、`{ period: 'last_week', edge: 'from' }`のような期間の境界値も送信できます。どちらの方向でも、今日を含む月を省略して、その日を抜いて考えることになります。ハンドラーや承認チェックには、ISOの日付が付与されます。誕生日などの具体的な日付には、`z.iso.date().meta({ relative: false })`を使用してください。ツールの外側にある元のZodスキーマは、変更されていません。相対的な日付は、ネストされたオブジェクトや配列、オプションやナレッジブール型のフィールド、ユニオン型のデータなど、さまざまなタイプのオブジェクトのプロパティで利用されます。タプル、レコード、再帰的スキーマについては、ISO形式の日付を指定してください。

デフォルトでは、UTCが使用されており、週の始まりは月曜日です。別の取引日については、呼び出し時に信頼できるアプリケーションの状態から`calendar: { today, timeZone, weekStartsOn: 0 }`を通過させます。保存された確認メッセージは、元の日付が保持されます。営業日と休業日は業務側で決定します。耐久性のある操作の日付を変更する際には、実行バージョンも変更する必要があります。

### ユーザーが指定した値を裏付ける

各フィールドについて、どの時点でそのフィールドを空欄にするかを説明してください。たとえば、実際の在庫と目標値や変更案を区別します。操作のレビューでは、実行前に提案された値を、その実行内容と照らし合わせて確認します。敏感な情報については、その出典も同時に提供してもらうようにしてください。リクエスト内でそのことが実際に発生しているかを確認し、ツール内の記録、単位、およびビジネス上の制約を確認します。

## リクエスト間でカタログを共有する

`inventory.read` で許可したすべての在庫検索に同じアクセス権を与える場合は、[認証の例](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp)のように権限マップを使います。対象となるレコードに依存するアクセスを行う場合は、`createToolCatalog`に2番目の引数を提供してください。このフォームは、ツールを認証された所有者に結びつけます。ユーザーのデータやサービスを、リクエストのコンテキスト内に保持しておきます。オーナースコープのフォームでは、読み取り操作やアクションが許可されます。各読み取り結果を、1つの許可ポリシーにのみ関連付けるように、1回ずつ登録する必要があります。

```ts
import { ToolKind, createToolCatalog, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  permissions: readonly string[];
  canRead(sku: string): Promise<boolean>;
  count(sku: string): Promise<number>;
};
const stock = tool({
  kind: ToolKind.Read,
  description: 'Count stock by SKU',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.count(sku),
});
const entries = { stock: { tool: stock, permissions: ['inventory.read'] } } as const;
const catalog = createToolCatalog<typeof entries, Services>(entries, {
  visible: (rule, services) => rule.permissions.every(name => services.permissions.includes(name)),
  async authorize(rule, input, services) {
    if (typeof input.sku !== 'string' || !(await services.canRead(input.sku))) {
      throw new Error('Access denied');
    }
  },
});
```

ワークスペースとしては、`createMcpServer({ name, version, catalog })`を使用してください。アプリ内のチャットでは、`tools: catalog.tools`を使ってエージェントを一度だけ作成します。会話を、サーバーから生成されるオーナーと、各リクエストごとに生成される一意のメンバーシップに結びつけます。

```ts
await agent.run(message, {
  ...catalog.access(services, approve),
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

カタログエージェントには、`startThread`および`resumeThread`を含む範囲が必要です。メンバーシップを変更した後に、新しいスレッドを開始します。古い、詳細が記載されていないカタログの履歴データは、アクセスできません。所有権の証明がない限り、それらを新しいスコープにコピーしてはいけません。

リクエストごとに承認を得る処理を省略すると、カタログは読み取り専用の状態になります。カタログ許可とは、アプリケーションのポリシーを示すラベルです。ホストが呼び出し元を認証し、アクセスできる業務レコードを決定します。

もし、チャットがすでに何かを選択している場合は、その登録された定義を`await catalog.read(stock, { sku: 'red' }, services)`に渡してください。これにより、MCPと同じスコープ内でのスキーマ、可視性、およびライブパーミッションが確認されます。元の定義オブジェクトを使用してください。コピーされたもの、未登録の読み取り内容、および実行された操作はすべて拒否されます。結果をモデルに渡す前に、答えが必要なフィールドのみをプロジェクトに含めるようにしてください。

共有されるビジネスカレンダーの場合は、カタログ内の`calendar: services => ({ timeZone: services.timeZone })`を設定してください。`catalog.read`も`catalog.access`も、そしてMCPカタログアダプターも、すべてそれを使用しています。セット`today`は、ビジネス日が明確にわかっている場合にのみ有効です。

複数の店舗のうち 1 店舗だけを編集できるユーザーには、次の確認を行います。

1. `visible(rule, services)` は操作を許可する店舗が 1 つでもあるか確認します。
2. `authorize(rule, input, services)` は指定の店舗について確認し、許可がなければ例外を送出します。成功した場合、何も返さない。ブール値を含む、どんな返される値でも、このチェックに合格しません。オプションの`scope(services, work)`を使用すると、これらの読み取り操作をプライマリデータベースにルーティングすることができます。
3. アクションを行う場合は、`authorize`にあるターゲットを確認してください。ホストが全ての確認プロセスを管理する場合は、`approval: 'not_required'`を使用してください。自分自身で確認が必要なツールは、カタログコールバックによってロック解除されることはありません。ホストは、`catalog.access(services, approve)`を通じて承認コールバックを提供しなければなりません。この操作およびその引数が信頼できるものであることを確認した後のみ、キーを返します。設定されたプレビューレビューは、カタログがそのレシートを受け取る前に、その操作が可能でなければなりません。所有者によって定義されたカタログでは、`approvedAction`で囲まれたアクションは拒否されます。なぜなら、そのカタログはすでにそのアクションを処理しているからです。
4. 承認された後、実行時には、再びアクセスチェックが行われます。承認された変更を適用するには、`execute(input, { context, idempotencyKey })`を使用してください。
5. 回復期間中、カタログは再び可視性をチェックし、`scope`内でのアクセスを許可します。元の入力データは、もはや利用できない可能性があります。ホスト側の`reconcile`は、認証されたテナント側のデータベースからそのキーを検索し、現在のユーザーがそのレシートに対してどのようなアクセス権を持っているかを確認する必要があります。元のターゲットチェックでは、`authorize`へのアクセスが許可されません。

業務トランザクション内で所有権とリビジョンを確認し、冪等性を確保します。`toModelOutput`を使用して、スタンドアロンコールやMCPコールのために、公開されているフィールドを選択してください。

### 既存の AI SDK モデルとメッセージテーブルを使う

プロバイダが構造化された出力をサポートしている場合は、`@agent-inside/core/ai-sdk`から`aiSdkDecisions(model)`を使用してください。このモデルは、分類やレビューを行うことで、その使用頻度を高めることができます。

既にチャットの記録を持っているアプリの場合は、承認された行を時間順に読み込みます。1つのリクエストごとに、1つのアダプターを作成します。各行には、一意の文字列ID、ユーザーまたはアシスタントの役割、そしてテキスト内容が含まれています。

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools, storage: { conversations: history.conversations } })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

この一時的なスレッドIDは、このリクエストに属しています。読み取ったバージョンを条件とし、新しいメッセージの組と新しいチェックポイントをアトミックに保存します。代替品が返されない場合は、以前のチェックポイントの状態を維持します。このチェックポイントは、アシスタント行のIDを参照しています。その行を含む、完全なペアをロードします。割り込み処理やリカバリー処理には、耐久性の高いThreadStoreを使用してください。

### 長い文書の読み取り

読み取りツールでは、`@agent-inside/core/context`から`textPage(source, offset)`を使用してください。0から始まる、任意の整数オフセットを受け入れます。モデルに対して、次のページでも返される`nextOffset`を変更せずに保持するように指示してください。また、ドキュメントのバージョンやフィルターも同じ状態のままにしてください。「空のカーソル」が、その終わりを示しています。各読み取り操作において、アクセス権を再確認する必要があります。デフォルトの8キビの予算には、JSONのエスケープ文字やカーソルが含まれています。3番目の引数を使って、他の証拠を記載するためのスペースを確保しましょう。1ページだけでは、全体の数値を把握することはできません。

ルーティングがAI SDK経路での読み取りを選択した場合、`nextCursor`に何らかのデータが存在する場合、または`nextOffset`が正の整数である場合、その読み取り機能は、別の呼び出しのために利用可能な状態に保たれます。このモデルは、現在のページから回答を得ることができます。追加の呼び出しにも毎回レビューが必要で、ターンの上限に数えられます。

リストを変更する場合は、`@agent-inside/core/tools`から`pageToolResult(await search(filters), cursor)`を使用してください。**すべての呼び出し**を認可し、データを取得してください。小さいJSONの結果が通過します。より大きなものは、`text`の中にJSONの抜粋が含まれており、さらに`nextCursor`のような不透明なものも含まれています。モデルに対して、フィルターを固定状態に保つように指示してください。また、`restarted`が真である場合には、以前に抽出されたデータを捨て去り、空のカーソルで処理を終えます。決定的な順序を使用してください。カーソルは、内容が変更されたことを検出し、アクセスを許可しません。

自動再起動処理には、入力名`cursor`を使用してください。1回のターン内で、同じツールやフィルターを使用して作成された、モデルの入力値や保存された会話の証拠の、以前のページが再初期化されます。実行記録には、依然として各処理の内容が記録されています。デフォルトの管理用ループでは、3つの8キビのページを読み取り、4つのステップを経て応答を行います。読み取り専用のAI SDKカタログでは、複数の読み取り操作が行われ、少なくとも1つのパブリックな出力スキーマがある場合、デフォルトで5ステップが実行されます。これは、4回の読み取り操作と1つの回答を得るのに十分です。明示的な制限は依然として適用されます。より大きな比較を行う場合は、そのツールからコンパクトなプロジェクションや集約結果を取得してください。欠落しているページでは、全体の数を正確に把握することはできません。

大きな JSON 値を返す読み取りには、定義に `paginate: true` を設定します。ChatおよびMCPツールは、オプションとして`cursor`を受け取り、同じページを返します。Trusted `catalog.read`による呼び出しは、依然として元の入力値を正しく処理し、完全な結果を返します。ネイティブのカーソルを使用する場合は、このオプションをオフにしてください。カスタムの読み取りの場合は、`@agent-inside/core/tools`から`pageCursor`を使用して、`cursor`フィールドのスキーマとします。自動ページングでは、フィールドレベルでのチェックを行いながら、閉じられたオブジェクトスキーマや、ストリップされたオブジェクトスキーマも受け入れられます。オブジェクト全体を細かく調整する場合、オープンなオブジェクトやカスタムカーソルを使用する場合は、`pageToolResult`を明示的に使用する必要があります。そうしないと、トランスポートフィールドがビジネスルールを満たすことができなくなってしまいます。

`guardReads`を通じてフィールドを追加するには、フィールドレベルの検証が必要な閉じたオブジェクトが必要です。オブジェクト全体に関するルールの場合は、すべてのフィールドを明示的に宣言し、実際に使用されるビジネスフィールドのみを選択します。また、`execute`内のコンテキストに基づいて、ターゲットに対する権限を設定します。空のフィールドを持つ警備員にとっては、ただ空のオブジェクトとそのコンテキストしか見えない。

### アクションの識別と通知

スキーマ変換後も、承認されたアクションの入力値は、JSONのままに保持されます。コレクションには配列を、日付にはISO形式の文字列を使用してください。オブジェクトのキーの順序は、承認時と実行時で異なっても構いません。配列の順序は非常に重要です。処理結果の記録を使えるのは一度だけです。バインド操作におけるオプションの`onActionStart`は、ベストエフォート型の通知です。例外や、拒否された約束があっても、それによって書くことをやめることはできない。すべての入場に関する決定は、承認や許可のコールバック処理の中に含めるようにしてください。

## 公開する結果を検証する

セット`outputSchema`を、ページング、履歴の処理、またはチャットへの送信前に、その結果を確認または変換するために、ポータブルな形式で扱います。そして、セットMCPも同様です。このスキーマは、非同期なものを含む、任意の標準スキーマバリアナルとして機能することができます。失敗した検証の結果は、何も表示されません。信頼できる`catalog.read`は、検証された、ページ化されていない値を得ることができます。

```ts
const stock = tool({
  kind: ToolKind.Read,
  description: 'Check warehouse stock',
  inputSchema: z.object({ sku: z.string() }),
  execute: ({ sku }) => inventory.find(sku),
  outputSchema: z.object({ quantity: z.number().int() }),
});
```

アクションについては、`outputSchema`は、`toModelOutput`によって明示的に選択されたフィールドのみを検証します。もし、書き込み後、standaloneやMCPの呼び出しが`{ status: 'completed' }`しか受け取れない場合、プロジェクションやバリデーションが失敗します。チャットの際には、[アクションの応答](conversations.md#actions-and-existing-tools)を使用してください。提案には、出力スキーマを持つことはできません。

## 画面の対象を現在の店舗に限定する

サーバーは在庫を確認することができます。また、マネージャーもボトルを予約することができます。チャット用のカタログを1つ用意し、MCPについても同様に管理してください。また、各ユーザーには、自分が使用できる操作のみを許可してください。[既存のツールを移行するということですか？](tool-migration.md)

Coreを使って、その操作を一度定義してください。保護されたカタログの場合は、その公開名で`{ tool: operation, permissions: ['inventory.read'] }`を登録してください。リストに記載されているすべての権限は、必ず最新の状態である必要があります。検索は、承認なしで実行されることがあります。書き込みを行う際には、必ず[その承認ポリシー](confirmation.md)を宣言する必要があります。

ツールに、ユーザー向けのオプション的な`title`を指定してください。`tool.started`と`tool.completed`には`event.title ?? event.name`を使用してください。承認の概要、変更点、および警告情報が表示されている場合には、`interrupt.title`を表示します。呼び出しと権限には引き続きマップのキーを使います。MCP人のクライアントは、`tools/list`で同じタイトルを受け取ります。

以下の保護された`stock`ツールとの通常の会話では、`auth`を`createAgent`に、信頼できる`principal`を`run`に渡してください。[アプリ内での会話](../../sdk/typescript/auth/README.md#in-app-conversations)を参照してください。スクリーンが、カスタムなリクエストスキーマや、型付けされた応答、または各リクエストごとの認証が必要な場合には、ポータブルなリーダーを使用することができます。認証後、サーバーが信頼できる店舗情報を渡します。

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, draftReply, definePermissions, tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

const Permission = { InventoryRead: 'inventory.read' } as const;
const { isPermission } = definePermissions(Permission);
type Shop = { name: string; count(item: string): Promise<number> };
const countStock = tool({
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

const { stock } = createToolCatalog({
  stock: { tool: countStock, permissions: [Permission.InventoryRead] },
});

// 各ステップで信頼できるリクエストコンテキストからアクセス権を決定します。
type CurrentAccess = () => Promise<{ shop: Shop; permissions: readonly string[] } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  return createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock: draftReply(stock, { instructions: 'Explain the current stock.' }) },
    request: {
      schema: z.object({ message: z.string().trim().min(1) }),
      async prepare({ message }) {
        const access = await currentAccess();
        if (!access) return new Response('Forbidden', { status: 403 });
        return { message, context: access.shop, permissions: access.permissions.filter(isPermission) };
      },
      reply: (message, details) => ({ message, fields: [], action: null, ...details }),
      guard: {
        fields: { shop: z.string().nullable() },
        check({ shop: requested }, current: Shop) {
          if (requested !== null && requested !== current.name) return 'Select that shop first.';
        },
      },
    },
  });
}
```

共有されている`stock`ツールでは、`{ stock: 12 }`のような、公開されている情報のみが返されます。直接、MCPや代理店に登録してください。画面上では、`draftReply`がその事実を「レビュー済みの草案」に渡し、受け入れられたテキストを`reply`でフォーマットします。セット`includeQuestion: false`を使用すると、ドラフト入力から最新の質問が除外されます。スクリーンガードが、その場を走り抜けていく。警備員の拒否により、選択手続きがスキップされます。`fromEvidence`を直接使用する場合は、必ずスクリーン固有のハンドラーや構造化されたハンドラーでのみ使用してください。証拠は、単なるツールの結果として扱うことはできません。

保護されているポータブルデータの読み取りのために、`prepare`からの戻り電流のサーバー権限を返します。ルーティングを行う前には、すべての許可を得る必要があります。許可を省略すると、マークされていないポータブルリーダーでの読み取りのみが選択されます。空のリストを使うと、すべてのポータブルな読み取りが非表示になります。ポータブルアクションや提案書は、この読み取り専用のパス上では実行できません。

`tools`に、同じチェックを継承できる別のツールを登録してください。オプションの`guard`は、各ツールのZod4オブジェクトに共有フィールドを追加し、すべての入力値を検証します。また、スコープを確認した後、実行前にその共有フィールドを削除します。メッセージまたは応答が返ると呼び出しは停止します。サーバーは、すべての操作を承認する必要があります。レストランアプリでは、`policies`というオプションを使って、ブランチ名を指定できない少数のツールを除外しています。`scoped: false`

ここでは、有効な入力値を持つ、読み取り専用のサーバーツールのみを登録できます。プロバイダーのツールや、SDKの承認フローが拒否されました。文字列は`reply`を通過し、構造化された応答や`fromEvidence`の結果はそのまま通過します。一方、得られなかった結果については、再試行が求められます。HTTPの配達については、[カスタムリクエスト](screen.md#custom-requests)をご覧ください。

### 関連する読み取りのレビュー

グループリストには、ストアが受け入れる可能な`groupId`が返されます。そのツールが何をするかを説明し、その入力値や公開可能な出力値についても記述してください。例えば、レビュアーは、あるステップで提供される読み取り結果のサインを見ることができます。

```text
listGroups() -> { groupId, name }[]
listStores(groupId) -> { storeId, name }[]
getStock(storeId) -> number
listTags() -> string[]
```

DirectとAI SDKエージェントは、複数の読み取りが可能であり、少なくとも1つが公開された出力スキーマを宣言している場合に、このコンテキストを理解することができます。この要約には、フィールドの名前、プリミティブ型、および配列についての情報が記載されています。記録されている値は省略されています。これらの条件を満たす読み取り専用のカタログでは、最初の選択肢は生成されるものになります。したがって、モデルは前提条件から始めることができます。混合されたカタログは、従来の分類方法をそのまま維持します。

レビュアーが受け取るサマリーは、各JSONでエンコードされたシグネチャを1つずつ加えて、合計4,096個のUTF-16コード単位に収まる場合にのみ表示されます。大きな要約を省略しても、最初の選択肢やステップの数には何の変化もありません。

フィールド名のマッチングは、アクセス許可には何の影響も与えません。アプリケーション内で、要求されたレコードが正しいかどうかを確認します。もし、どのような権限を持つ者からも事実を確認できない場合、その代理人はその制限について説明することができます。同じ読み取り結果や引数に対して、何度も拒否が続くと、それは再検討される必要がある。1世代分の予備を含む、必要な検索処理が残っています。これについては、後ほど説明します。
