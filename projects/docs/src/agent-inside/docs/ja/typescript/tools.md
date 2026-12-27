---
title: "TypeScript ツール"
sourceRevision: "d1541c4dfd61cc8d988aac79928b239065b7cdd8ac29dc40ef607b7e13d381ea"
---

ツールは説明と入出力スキーマを備えたアプリの関数です。空席照会の `tables` を例にします。

```ts id=tools-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

<!-- text=tools-overview -->
このガイドでは、`tool()` に渡すプロパティと作成したツールの拡張およびテスト方法を説明します。

## ツールの構成

<!-- text=tools-schema -->
TypeScript は `tables` の引数と戻り値の型を `tool()` に渡したスキーマから推論します。ここでは `guests` が `number` で、関数が `Promise<string[]>` を返します。

<!-- text=tools-definition -->
| プロパティ | 用途 | `tables` の例 |
| --- | --- | --- |
| `description` | チャットモデルや MCP クライアントにツールの役割を伝える | 「今夜の空席を調べる」 |
| `enabled` | 真偽値または関数で利用可否を決める | `true` で誰でも空席を照会できる |
| `inputSchema` | 実行前に引数を検証する | `guests` に正の整数を要求する |
| `outputSchema` | 戻り値を検証する | 時刻を表す文字列の配列を想定します。空席がなければ空配列 `[]` も有効です |
| `execute` | 検証済みの引数で操作を実行する | 4 人なら `19:00` と `20:00`、6 人なら `20:00` のみを返す |

## ツールを拡張する

### 1. 既存の関数を再利用する

予約アプリの検索画面ですでに `findTables` を使っているとします。ツールにも同じルールを書くと営業時間や予約人数の上限が変わるたびに 2 箇所を直す必要があります。

```ts id=tools-find-tables
function findTables(guests: number) {
  if (guests > 6) {
    return []
  }
  return guests <= 4 ? ['19:00', '20:00'] : ['20:00']
}
```

`tables` の空席判定を `findTables` の呼び出しに置き換えます。

```diff id=tools-reuse-function
- execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
+ execute: ({ guests }) => findTables(guests),
```

### 2. `context` でアプリのデータを渡す

「今夜 4 人で入れますか？」から人数がわかります。空席を照会できるかはアプリが決めます。人数を `tables` に渡し、認証済みユーザーの詳細は `context` で別に渡します。

ログイン済みユーザーの ID と権限を表す `Context` 型を定義します。`context` に明示的に型注釈を付け、ID の欠落や権限の綴り間違いを型チェッカーで検出します。

```ts id=tools-context
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = {
  userId: 'U1',
  permission: 'readonly',
}
```

### 3. `enabled` でアクセスを制御する

`enabled` が `true` だと権限が `none` のユーザーも空席を照会できます。各ユーザーの読み取り権限を調べる関数を渡します。

SDK はアプリの `context` を `enabled` に指定した関数に渡します。

```diff id=tools-restrict-access
  const tables = tool({
    description: 'Check table availability tonight',
-   enabled: true,
+   enabled: (context: Context) =>
+     context.permission === 'readonly' || context.permission === 'readwrite',
    inputSchema: z.object({ guests: z.int().positive() }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => findTables(guests),
  })
```

ユーザー U1 は `readonly` 権限を持つため確認結果は `true` です。ツールは `findTables` で 4 人が予約できる時間を返します。

```ts id=tools-call-with-context
const times = await tables({ guests: 4 }, { context, storage })
console.log(times) // ['19:00', '20:00']
```

権限が `none` なら確認結果は `false` です。`tables` を直接呼ぶと `Error: Access denied` が `findTables` の実行前に発生します。空の結果 `[]` は照会に成功したものの空席がないという意味です。

## 公開できるフィールドだけを返す

たとえばアプリには仕入先 ID が必要でも、ワインの価格を調べる人には名前と価格だけで十分です。完全なレコードはアプリに保持します。チャットや MCP に結果が届く前に、読み取り処理の中で公開を許可したフィールドだけを選びます。バリデーターによっては余分なフィールドも受け入れ、そのまま残すためです。

```ts id=tools-public-fields
function findWine(id: number) {
  return { id, name: 'Riesling', price: 3200, supplierId: 'internal' }
}

const wine = tool({
  description: 'Look up a wine and its public price in JPY',
  enabled: true,
  inputSchema: z.object({ id: z.int() }),
  outputSchema: z.object({ name: z.string(), price: z.int() }),
  execute: ({ id }) => {
    const { name, price } = findWine(id)
    return { name, price }
  },
})

console.log(await wine({ id: 1 })) // { name: 'Riesling', price: 3200 }
```

ツールを直接呼び出した場合も、返るのは選んだフィールドだけです。完全なレコードが必要な場合は、アプリ内でアクセス権限のある箇所から元の関数を呼び出します。公開スキーマや説明に非公開の名前、例、既定値を含めないでください。表示テキストをカスタマイズしても、MCP クライアントは構造化された結果を読めます。

## ツールをテストする

### 1. モデルなしでテストする

`tables` を直接呼べば、モデルや API キーなしで各人数をテストできます。

```ts id=tools-test-availability
import assert from 'node:assert/strict'

assert.deepEqual(await tables({ guests: 4 }, { context, storage }), ['19:00', '20:00'])
assert.deepEqual(await tables({ guests: 6 }, { context, storage }), ['20:00'])
assert.deepEqual(await tables({ guests: 7 }, { context, storage }), [])
await assert.rejects(tables({ guests: 0 }, { context, storage }))
```

7 人では十分な大きさのテーブルがないので空の結果が返ります。0 人は無効なので例外を期待します。

### 2. アクセス制御をテストする

先ほどは `readonly` 権限でテストしました。同じ 4 人の依頼を全権限（`readwrite`）と権限なし（`none`）で試します。

```ts id=tools-test-permissions
const editor: Context = { ...context, permission: 'readwrite' }
const denied: Context = { ...context, permission: 'none' }

assert.deepEqual(await tables({ guests: 4 }, { context: editor, storage }), ['19:00', '20:00'])
await assert.rejects(tables({ guests: 4 }, { context: denied, storage }), {
  name: 'Error',
  message: 'Access denied',
})
```

## 複数のツールを使う

空席照会に加えて自分の予約も確認できるようにします。予約照会ツール `getBooking` は同じ `Context` 型を `tables` と共有します。

<!-- text=tools-ownership -->
読み取り権限を `enabled` で、予約の所有者を `execute` で確認します。第 2 引数の型を `ToolContext<Context>` にすると、アプリが渡したユーザー ID に `context.userId` からアクセスできます。

```ts id=tools-get-booking
import type { ToolContext } from '@agent-inside/core'

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

2 関数を `tools` にまとめます。チャットと MCP では `tables` と `getBooking` という名前で公開されます。

```ts id=tools-collect-tools
const tools = { tables, getBooking }
```

<!-- text=tools-register -->
`tools` を `createAgent()` または `createMcpServer()` に渡して両方のツールを登録します。

```ts id=tools-register-tools
const agent = createAgent({ model: openai('gpt-4.1'), tools })
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

両ツールが同じ `Context` 型を使うので、ユーザー情報はリクエストごとに 1 回渡せば十分です。

<!-- text=tools-context -->
- チャットでは `{ context, storage }` を `agent.run()` の第 2 引数に渡します。
- MCP では `{ context }` を `server.handle()` の第 2 引数に渡します。

`readonly` 権限の U1 には `tables` と `getBooking` が両方とも MCP の `tools/list` 応答に表示されます。`none` ではどちらも一覧に現れず、チャットモデルにも渡りません。

チャットから承認までの流れ全体を確認するには、[エージェントをオフラインでテスト](../testing.md)します。

## まとめ

`findTables` を再利用し、入出力の検証とユーザーごとのアクセス確認を追加しました。どの動作もモデルや API キーなしでテストできました。

ツールを追加するときも個別に動作とアクセス規則を定義できます。同じ実装とテストで直接呼び出し、チャット、MCP に対応します。
