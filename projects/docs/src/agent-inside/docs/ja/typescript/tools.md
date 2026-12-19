---
title: "スコープを共有するツールの定義"
sourceRevision: 97206de0bb03a1c679e7dc5c11fb6528b6378b8332c8fc072a41dd7c2baec7fd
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

アプリの `Venue` 型を使います。両方のコンストラクターに `tools` を渡します。アクセスを手動で管理する場合は `agent.run(message, { context })` と `mcp.handle(request, { context })` を使います。認証を使う場合は既存のアクセスポリシーからコンテキストを渡します。

MCP では `enabled` を明示します。認証済みメンバー全員に許可するには `true` を使います。通常の公開ツールでは省略すると有効になります。同期述語は複数回実行される場合があるので I/O と副作用を避けます。無効なツールはモデルや MCP 一覧に表示されず、直接呼び出しも拒否されます。認可と対象の確認はサービスで行います。利用可否の設定でできるのはアクセスの制限だけです。

有効なツールの組で会話履歴を分けます。アクセス権が変わったら古い会話記録を非表示にし、新しいスレッドを開始します。同じツールが別のレコードを公開する場合は[スコープ](http.md#per-user-tool-permissions)も変更します。

`run` または `handle` を呼ぶたびに同じ非公開の `context` を渡します。履歴のスコープは同じ認可済みユーザーに限定します。利用可否は分類と生成の前に確認されます。

## 変更内容を確認する

利用者が「4 人ならいくら？」と尋ねます。予約サービスは、2 人で 11,500 円から 8,000 円増えて、4 人で 19,500 円という見積もりを返します。サーバー上で、ゲストが選択した予約に対して、既存の`BookingService`を`context.booking`に置き換えてください。その `quote` メソッドは現在の予約を読み、何も保存せずに新しい合計金額を計算します。

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService; canChange: boolean }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  enabled: (context: BookingContext['context']) => context.canChange,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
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

const bookingTools = { update: updateBooking };
```

`bookingTools` を `tools` として渡し、毎ターン[コンテキスト](http.md#per-user-tool-permissions)を指定します。「3 人に変更して」には[確認のため一時停止](confirmation.md)し、返された変更を表示します。リビジョンを予約と見積金額に紐付けます。承認時に `booking.change` は同一トランザクションでアクセスを再確認し、そのリビジョンを検証して冪等性キーごとに一度だけ変更を適用します。サービスは確定した人数と円単位の合計額を返します。出力検証には受領記録からこの 2 項目だけを取り出します。

`preview` のみの場合、チャットエージェントは同じ `enabled` チェックの下で読み取りを提供し、変更には承認を求めます。見積もりで保留中の承認は作成されません。明示的な変更依頼には新たに見積もりを作成します。

モデルと呼び出し元の両方に全表示項目を安全に公開できる場合だけ `approval` を省略します。確認専用のプレビューには `approval: 'required'` を維持します。承認ポリシーを明示すると自動公開は無効になります。MCP と `bindTools` では登録した項目だけを公開します。

独立した見積もりには専用のアクセスチェックを持つ読み取りを登録し、料金計算をアクションと共有します。これで MCP クライアントからも見積もりを依頼できます。[プロジェクトのアクセス権](../../examples/typescript/access.mjs)をご覧ください。チャットではアクション名の先頭に `preview_` を付け、最初の 64 文字を使います。この範囲で区別できる名前を選んでください。

どちらの操作も利用可能なため、このフレームワークでは、明示的な変更を直接実行することができ、事前のプレビューは不要です。必要な確認は、その情報が明らかになった時に行われると記されています。単にその内容を読むだけでは、何か隠されたアクションを実行するよう促すものではありません。特別な設定は必要ありません。これらの説明が、選択の際の指針となります。彼らは、ユーザーの意図を正確に把握することができません。ホストが実行要求を確立するまで、直ちに何も書き込まないようにしてください。重要な変更は、承認を得た後に行うようにしてください。

読み取りはアクションの入力検証とプレビューを使い、概要、変更、警告だけを返します。承認の消費や `execute` の呼び出しは行いません。表示項目は各受信者に公開されるものとして扱います。プレビューには読み取り専用のサービスを渡します。コールバックはアプリのコードなので、ライブラリ側でメール送信やカードへの請求を防ぐことはできません。

ターゲットとして`summary`を使用してください。決定に影響を与える事実を、`changes`に記入してください。各エントリには、`before`や`after`、またはその両方が含まれています。ネストされた値とは、締切日と、そのタイムゾーン、および料金を一緒に保持するものです。`warnings`を、保証できないような状況、例えば、配達が保証できない場合に使用します。未知の値は、ゼロとして扱うのではなく、省略しておきます。確定前に利用者が知っておくべき副作用をすべて含めます。

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

ホスト側で報告されている19,500円という金額と、実際の支出限度額を比較してみてください。たとえ、モデルが異なる数値を報告しているとしてもです。

## 組み込みの読み取り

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

このリクエストで認可された観測結果だけを渡します。`readTurn` のインデックスが不明な場合や明示的な null の場合は `project` に `undefined` が渡ります。フィールドを省略すると検証に失敗します。他のターンで代替されることはありません。非公開の履歴はチャット内に留めます。`enabled` で検索対象を現在のユーザーに限定します。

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

[Agent Inside Auth](../../sdk/typescript/auth/README.md) では各ツールに `enabled` を設定します。低水準アダプターでは `operation.enabled(context)` で絞り込み、同じ信頼できる `context` を `operation.execute` に渡します。操作側でも検証、承認、実行の前に再確認します。

`tools` を `createAgent({ model, tools })` または `createMcpServer({ name, version, tools })` に直接渡します。共有マップではエージェントの予約名 `ask_user`、`answer_question`、`explain_blocker` を避けてください。MCP 専用のマップでは予約されていません。

`ToolContext<Services>` で各ハンドラーの依存関係を宣言します。在庫と料金のハンドラーを含むマップでは、TypeScript は実行コンテキストに両方のサービスを要求します。どちらの経路でも Zod 変換前の入力形式を記述し、呼び出しごとに一度検証します。MCP クライアントで既定値を使える場合でも、厳密なモデルスキーマでは明示的な値が必要になることがあります。

モデル呼び出しの場合、`z.object()`は、Zodがそれらを除去する前に、宣言されていないフィールドを無効にしてしまいます。これには、ネストされたオブジェクトや配列内のフィールドも含まれます。重複するオブジェクトのバリエーションを表す場合は、`z.discriminatedUnion()`を使用し、その後に文字列表現や列挙型を指定します。通常の`z.union()`では、バリデータは、文字列の値であっても、それを強制したり、置き換えたりすることができます。もし、候補となるブランチが、与えられたフィールドを無視できる場合、その呼び出しは拒否されます。タグのないユニオンでは、解析結果にも入力フィールドを残す必要があります。たとえば、フォールバックで `[{ booking: "K8" }]` を `["current"]` に変換することはできません。フィールド名の変更はハンドラー内で行ってください。検証前にバッチが拒否され、タグのないユニオンにフィールドを確認できないオブジェクトや配列が含まれている場合、エージェントはユーザーに確認を求めます。意図的に開いておくオブジェクトには、`z.looseObject()`または`.catchall()`を使用してください。

もし、ある行動や提案に、何も明記されていないフィールドがある場合、エージェントはその点について明確に説明を求めることができます。ユーザーが新しい入力を提供するまで、そのフィールドを削除して、操作を再試行することはできません。宣言されたフィールドの値が正しくない場合や、検索結果が正しくない場合でも、そのままでは修正できません。

アダプターの作成者は、代わりに`operations`を使って、各操作の名前、`kind`、説明、JSON Schema、そして`parameters`と`execute(args, { context, abortSignal })`に記載されている情報にアクセスすることができます。無効な引数を渡した場合、ハンドラーが呼び出されず、`undefined`が返されます。実行オプションに`onInvalidArguments(fields)`を指定することで、このケースを、`undefined`を返すハンドラーと区別することができます。このコールバックには、宣言されている上位レベルのフィールド名のみが渡されます。また、オブジェクトレベルのエラーが発生した場合には、空の配列が渡されることもあります。行動によって、承認が得られます。[同じ出力ポリシーを使用する](conversations.md#actions-and-existing-tools)アダプターは、発信者を認証し、許可されたツールを自動的に選択する必要があります。StreamableHTTPの場合も、同じマップを[createMcpServer](../../sdk/typescript/mcp/README.md)に渡します。MCP アダプターはモデルの実行と使用量の計上を外部クライアントに任せます。

各ローカル操作を定義する際には、`@agent-inside/core`から`tool`を使用してください。AI SDKアダプターは、モデルの呼び出しやスキーマの変換を処理します。Core は提案された引数を検証し、実行はホストに任せます。書き込みには、[アクション](conversations.md#actions-and-existing-tools)を選んでください。

ウェブ検索などの、プロバイダーがホストするツールは、遠隔で実行することができます。呼び出し元が使用できる機能のみを、プロバイダーに送信してください。登録時に、SDKの承認要件を満たすことができないプロバイダーのツールが拒否されました。なぜなら、アプリがリモート実行の前にそのチェックを実行できなかったからです。

ルート`tool`は、JSONという入力スキーマも公開する標準スキーマバリアラーをサポートしています。ZodやAI SDKがなくても、正常に動作します。`@agent-inside/core/tools`からの`pageCursor`のエクスポートは、Zodオブジェクトで使用されるためのZodスキーマです。

## 移植可能なツールでの日付

予約日には `z.iso.date()` を使います。チャットと MCP は `2026-12-20` のような同じ ISO 値を渡します。承認する人が変更対象の日付を正確に確認できるよう、その値をプレビューに表示します。

相対日付の依頼には、信頼できるアプリの状態から選択店舗の営業日を渡します。例えば午前 0 時を過ぎても土曜日の客に対応しているレストランでは次のコンテキストを使えます。

```ts
await agent.run('How many bookings tomorrow?', {
  instructions: 'Business date: 2026-12-19 (Saturday). Weeks start Monday.',
});
```

営業日や基準が不明確なら予約を検索する前に不足情報を尋ねます。スキーマが確認するのは日付の形式です。空席やその他の業務ルールは引き続きアプリで確認します。

### ユーザーが指定した値を裏付ける

各フィールドについて、どの時点でそのフィールドを空欄にするかを説明してください。たとえば、実際の在庫と目標値や変更案を区別します。操作のレビューでは、実行前に提案された値を、その実行内容と照らし合わせて確認します。敏感な情報については、その出典も同時に提供してもらうようにしてください。リクエスト内でそのことが実際に発生しているかを確認し、ツール内の記録、単位、およびビジネス上の制約を確認します。

## リクエスト間でツールを共有する

チャットと MCP で同じ `tools` マップを再利用します。サービスとアクセス権は現在のリクエストから解決します。共有する会話履歴をサーバーで決定した所有者スコープに紐付けます。アクセス権が変わったらメンバーシップのリビジョンを変更します。

```ts
const agent = createAgent({ model, tools });
await agent.run(message, {
  context: services,
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

直接呼び出すには `@agent-inside/core/tools` から `bindTools` をインポートします。

```ts
const [lookup] = bindTools({ stock });
const result = await lookup.execute({ sku: 'red' }, { context: services });
```

レコードの検査はサービスで行います。ページ分割された読み取りでは各ページでアクセスを再確認します。変更には[承認と復旧](confirmation.md)を使います。

### 既存の AI SDK モデルとメッセージテーブルを使う

プロバイダが構造化された出力をサポートしている場合は、`@agent-inside/core/ai-sdk`から`aiSdkDecisions(model)`を使用してください。このモデルは、分類やレビューを行うことで、その使用頻度を高めることができます。

既にチャットの記録を持っているアプリの場合は、承認された行を時間順に読み込みます。1つのリクエストごとに、1つのアダプターを作成します。各行には、一意の文字列ID、ユーザーまたはアシスタントの役割、そしてテキスト内容が含まれています。

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools }).threads({ conversations: history.conversations })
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

自動再開処理には入力名 `cursor` を使います。ターン内で再開すると、モデル入力と保存される会話の根拠では同じツールとフィルターの以前のページが置き換わります。実行ジャーナルにはすべての読み取りが記録されます。再試行がなければ 5 ステップで 4 ページの取得と 1 回の回答が可能です。表示されるツール数によってステップ上限は変わりません。大規模な比較ではツールから必要な項目や集計値を簡潔に返します。ページが欠けていると完全な合計を確定できません。

大きな JSON 値を返す読み取りの定義には `paginate: true` を設定します。チャットと MCP のツールは任意の `cursor` を受け付け、直接紐付けた場合と同じページを返します。独自のカーソルではこのオプションを無効にします。独自の読み取りでは `@agent-inside/core/tools` の `pageCursor` を `cursor` フィールドのスキーマに使います。自動ページ分割は未知のフィールドを拒否または除去し、項目単位で検査するオブジェクトスキーマに対応します。オブジェクト全体を検証する場合、任意の項目を許可する場合、独自カーソルを使う場合は、通信上のフィールドが業務ルールを満たしてしまわないよう `pageToolResult` を明示的に使います。

### アクションの識別と通知

スキーマ変換後も、承認されたアクションの入力値は、JSONのままに保持されます。コレクションには配列を、日付にはISO形式の文字列を使用してください。オブジェクトのキーの順序は、承認時と実行時で異なっても構いません。配列の順序は非常に重要です。処理結果の記録を使えるのは一度だけです。バインド操作におけるオプションの`onActionStart`は、ベストエフォート型の通知です。例外や、拒否された約束があっても、それによって書くことをやめることはできない。すべての入場に関する決定は、承認や許可のコールバック処理の中に含めるようにしてください。

## 公開する結果を検証する

移植可能な読み取りに `outputSchema` を設定すると、ページ分割、履歴への保存、チャットや MCP への配信の前に結果を検証または変換できます。非同期を含め、任意の Standard Schema バリデーターを使えます。検証に失敗した場合、結果は渡されません。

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

接客担当は在庫を確認でき、店長はさらにボトルを取り置きできます。チャットと MCP でツールマップを共有し、`enabled` で現在の店舗への所属を確認します。[既存のツールを移行する場合](tool-migration.md)

操作は一度だけ定義します。書き込みは[承認と復旧](confirmation.md)をご覧ください。

ツールには利用者向けに任意の `title` を付けられます。`tool.started` と `tool.completed` では `event.title ?? event.name` を使います。`interrupt.title` があれば承認の概要、変更、警告の上に表示します。呼び出しには引き続きマップのキーを使います。MCP クライアントにも `tools/list` で同じタイトルが届きます。

実行ごとに信頼できるサービスを `context` で渡します。独自のリクエストスキーマ、型付き返信、リクエストごとの認可が必要な画面でも移植可能な読み取りを使えます。認証後にサーバーが信頼できる店舗を渡します。

```ts
import { createAgent } from '@agent-inside/core';
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

type Shop = { name: string; canReadInventory: boolean; count(item: string): Promise<number> };
const stock = tool({
  enabled: (context: Shop) => context.canReadInventory,
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

// ターンごとに信頼できるリクエストコンテキストからアクセス権を解決します。
type CurrentAccess = () => Promise<{ shop: Shop } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  const agent = createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock },
  });
  return async (request: Request) => {
    const access = await currentAccess();
    if (!access) return new Response('Forbidden', { status: 403 });
    return agent.handle(request, { context: access.shop });
  };
}
```

認証済みの店舗サービスが検索を担当します。現在の店舗が対象の場合にだけ登録します。リクエストが別の店舗を指定できる場合、在庫を返す前にアプリの既存の対象チェックを通します。

画面では検証済みの `{ stock: 12 }` をレビュー対象の回答の根拠に使います。MCP 経由では同じツールがレコードを直接返します。毎ターン `handle` に最新のコンテキストを渡します。[独自のリクエスト](screen.md#custom-requests)をご覧ください。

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
