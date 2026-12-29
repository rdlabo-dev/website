---
title: "TypeScript ツール API"
sourceRevision: "e9d8b3f95bc52c52957f3a9a4c796d5a5f6634695d58340c40b4914907afb128"
---

## `tool()` のプロパティ

| プロパティ | 型 | 必須 | 既定値 | 用途 |
| --- | --- | --- | --- | --- |
| `id` | string | `preview` を定義する場合 | なし | レジストリ内で一意の固定識別子。 |
| `description` | string | はい | — | ツールを呼び出すタイミングを説明します。 |
| `enabled` | 真偽値または関数 | MCP | [呼び出し元による](#access-control-and-visibility) | アクセスを制御します。関数は `context` を受け取ります。 |
| `inputSchema` | オブジェクトスキーマ | はい | — | 引数を検証します。 |
| `outputSchema` | スキーマ | はい | — | 結果を検証します。 |
| `preview` | 関数 | 承認時 | 承認手順なし | 書き込みを行わずに[提案](../typescript/approval.md#ask-for-approval-before-running-a-tool)を作成します。 |
| `execute` | 関数 | はい | — | 検証済みの引数で操作を実行します。 |

返された関数は `id`、`description`、`enabled`、`inputSchema`、`outputSchema` を公開します。[TypeScript のシグネチャ](@agent-inside.core.md#tool)を参照してください。

## アクセス制御と公開範囲

| `enabled` | 直接の読み取り | チャット | MCP |
| --- | --- | --- | --- |
| 省略 | 許可 | 利用可能 | 登録失敗 |
| `true` | 許可 | 利用可能 | 利用可能 |
| `false` | 拒否 | 非表示 | 非表示 |
| 関数 | 真なら許可 | 真なら表示 | 真なら表示 |

直接呼び出しが拒否されると `Error: Access denied` がスローされ、`execute` は実行されません。アプリ側で該当ボタンを非表示にしていても[ツール内で権限を確認](../typescript/tools.md#3-control-access-with-enabled)してください。

[複数のツールを登録](../typescript/tools.md#use-multiple-tools)すると、エージェントと MCP サーバーは各ツールの要件を組み合わせた型を推論します。予約の照会に `userId` と `permission`、会場の検索に `venueId` が必要なら、3 つのプロパティをまとめて渡します。`context` に [`ToolServices<typeof tools>`](@agent-inside.core.md#toolservices) の型注釈を付けられます。

読み取りツールの説明には出力スキーマが含まれます。SDK は `z.json()` のように制約も説明も加えない汎用スキーマを省略します。予約の人数や料金など、呼び出し元が閲覧できるフィールドだけを含めます。

アクションではモデルに説明と入力スキーマを渡します。SDK はモデルへのリクエストに `outputSchema` を含めず、`execute` の後で結果の検証に使います。

## 登録名、`id`、`actionId`

| 識別子 | 例 | 用途 |
| --- | --- | --- |
| 登録名 | `updateBooking`（`tools: { updateBooking }` の場合） | モデルや MCP クライアントが呼び出す名前。 |
| `id` | `'booking.update'` | リクエストをまたいでツールを識別します。`preview` を定義する場合は必須です。 |
| `actionId` | `result.actionId` | 1 件の操作を識別します。承認や拒否にはユーザーが確認した ID を使います。 |

保存済みの会話を再開するときは登録名とツール ID を変えないでください。エージェントも MCP サーバーも、照会に割り当てた ID を含めて重複する ID を拒否します。

## `preview` と `execute` の引数

両ハンドラーは第 1 引数に検証済みの入力、第 2 引数に以下のプロパティを持つオブジェクトを受け取ります。どちらも Promise を返せます。

| プロパティ | 型 | 取得できる条件 |
| --- | --- | --- |
| `context` | アプリが定義 | 今回の呼び出しに対してアプリが渡した値。 |
| `signal` | AbortSignal | 照会、プレビュー、即時書き込みで利用できる場合。 |
| `revision` | string | 承認済みの書き込みのみ。確認された条件を識別します。 |
| `actionId` | string | 承認済みの書き込みとエージェントまたは MCP 経由の即時書き込みで処理記録を検索するために使います。ID だけでは承認の証明になりません。 |

承認後の書き込みが始まると、呼び出し元が切断しても SDK は結果を記録するまで処理を続けます。

## 直接呼び出しのプロパティ

| プロパティ | 型 | 必須 | 既定値 | 用途 |
| --- | --- | --- | --- | --- |
| `context` | アプリが定義 | 必要な場合 | なし | 現在の権限とサービス。 |
| `storage` | [ThreadStorage](../typescript/storage.md) | 提案、判断、復元 | なし | 許可された呼び出し元の提案と処理記録を保存します。 |
| `version` | string | いいえ | ツールの `id` | 提案、判断、復元には同じ契約バージョンを使います。 |
| `preview` | Boolean | いいえ | `true` | 新しい変更の承認を求めます。 |
| `approvalTimeoutMs` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値です。 |
| `actionId` | string | 判断時 | — | 表示された提案を識別します。 |
| `action` | string | 判断時 | — | `approve` または `reject` を渡します。 |
| `logger` | [ロガー](logging.md) | いいえ | なし | 現在の呼び出しを監視します。 |
| `signal` | AbortSignal | いいえ | なし | コミット前にキャンセルを要求します。復元時は省略します。 |

## 直接呼び出しの引数と戻り値

各呼び出しは Promise を返します。以下の例ではアプリが現在の `context` を渡し、保存済みの操作には同じスコープの `storage` も渡すとします。

### 予約を照会する

`getBooking({ bookingId: 'B42' }, { context, storage })` は検証済みの出力を返します。`logger`、`signal`、`storage` を渡せます。直接の読み取りでストアにアクセスすることはありません。

### 承認を求める

`updateBooking({ guests: 4 }, { context, storage })` は [Result](typescript-agent.md#result) を返します。ステータスが `pending` なら提案を表示します。引数は JSON で送ります。SDK は元の入力を保存し、承認時に再検証します。

プレビューの変更内容には有限の数値を使います。SDK は提案を保存する前に `NaN` や無限大の金額を拒否します。

直接提案する場合、TypeScript は `preview` から JSON フィールドの型を推論します。たとえば数値の `seats` を含む `changes: { seats }` を返すと、`result.status === 'pending'` を確認した後で `result.changes.seats.toFixed()` を使えます。直接承認で再度の判断が必要になると、現在のプレビューを再実行するので型は同じです。復元やチャットで受け取った変更は、使う前に構造を確認します。

### 承認または拒否

`updateBooking({ actionId, action: 'approve', context, storage })` は [Result](typescript-agent.md#result) を返します。オブジェクトを 1 つだけ渡し、元の引数は省略します。利用者が断った場合は `'reject'` を使います。再度 `pending` が返ったら新たな判断が必要です。書き込みが確定するのは `executed` のときだけです。

### 復元

`updateBooking.restore(threadId, { context, storage })` は第 1 引数にスレッド ID（文字列）を受け取ります。保存済みの結果を返し、スレッドに現在の操作がない場合は `null` を返します。

### 即時実行する

ツール定義の `preview` 関数は提案を作成します。呼び出し時に `preview: false` を渡すとこの処理を省略できます。アプリが即時実行を許可した場合に限り、信頼できるホストコードで設定します。直接即時実行する場合、SDK のアクション ID は渡されません。書き込みの重複防止にはアプリのリクエスト ID を使います。

たとえば `updateBooking({ guests: 4 }, { context, storage, preview: false })` にはリビジョンや操作 ID がなくても書き込めるハンドラーが必要です。[承認の例](../typescript/approval.md#ask-for-approval-before-running-a-tool)では意図的にこうした呼び出しを拒否しています。`version` と `approvalTimeoutMs` は省略します。呼び出しは検証済みの出力を返します。ハンドラーが `VersionConflictError` をスローした場合はアプリで捕捉します。永続ストレージからの復旧が必要な場合は[ストレージを使う承認](../typescript/approval.md)を利用します。

## スキーマ

直接の読み取りでは、非同期バリデーターを含めて [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema) を使えます。チャット、構造化出力、MCP には Standard JSON Schema V1 も実装するスキーマを選びます。`agent.handle` は `agent.run` と同じツールスキーマを使います。

- SDK はモデル入力に draft-07、ツールの結果と MCP に draft-2020-12 を使います。
- Zod 4 Classic の入力オブジェクトは、入れ子の予約詳細や配列内のオブジェクトも含め、既定で未知のキーを拒否します。入れ子のデータに追加フィールドを許可するには、catchall を宣言するか `z.looseObject` を使います。Zod オブジェクトを `inputSchema` に直接渡した場合、最上位の引数は引き続き厳密に検証されます。
- SDK は `.catch()` 内のスキーマをそのまま使います。ここで検証エラーが増えると、有効な人数がフォールバック値に置き換わるおそれがあるためです。人の判断が必要なフィールドではフォールバックを避けてください。
- 交差型、Zod Mini、その他のバリデーターを使う場合は、未知のキーの扱いをスキーマで設定します。パイプの前段で任意の入力を受け付けるなら、たとえば `z.unknown().pipe(z.strictObject({ guests: z.int() }))` のように結果を明示的に検証してください。
- 変換は決定的に行い、出力をスキーマで表現できるようにします。予約変更の入力は有効な `Date` オブジェクトや通常の JSON 値に変換できます。
