---
title: "ツール · TypeScript"
sourceRevision: 20c171f7e07336b5ad4a7c722a0c0b602db8c2e9158487223a8005044db430b1
---

読み取りツールは直接呼び出せる関数です。別の呼び出し元から使えるようにするには、同じ関数を[エージェント](agent.md)や [MCP サーバー](mcp.md)に渡します。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

この例は Node.js 24 で動作します。Zod を使っていますが、[別のバリデーターを再利用](#schemas)することもできます。

## 読み取り

このコードを `lookup.mjs` として保存し、`node lookup.mjs` を実行します。モデルも API キーも不要です。

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

4 人で検索すると 2 つの時間帯が返ります。6 人の場合、`await tables({ guests: 6 })` が返すのは `["20:00"]` だけです。

## tool()

`tools: { tables }` 内のキーがチャットと MCP でのツール名になります。

| オプション | 役割 |
| --- | --- |
| `description` | ツールをいつ使うかモデルに伝えます。 |
| `inputSchema` | 呼び出し元が渡す引数を検証します。 |
| `outputSchema` | 公開する結果を検証します。 |
| `execute` | 検証済みの引数でサービスを呼び出します。 |
| `enabled` | 呼び出し元ごとに[アクセスを制御](#context-and-permissions)します。 |

## スキーマ

直接の読み取りでは、非同期バリデーターを含めて [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema) を使えます。チャット、構造化出力、MCP には Standard JSON Schema V1 も実装するスキーマを選びます。`agent.handle` は `agent.run` と同じツールスキーマを使います。

- モデルの入力には draft-07、ツールの結果と MCP には draft-2020-12 を使います。
- Zod オブジェクトでは厳密なキー検査が維持されます。他のバリデーターでは必要に応じて追加フィールドを拒否するように設定してください。
- 変換は同じ入力に対して常に同じ結果を返し、出力をスキーマで表現できるようにします。承認時には元の入力を再検証します。

## コンテキストと権限

| `enabled` | 直接の読み取り | チャット | MCP |
| --- | --- | --- | --- |
| 省略 | 許可 | 利用可能 | 登録失敗 |
| `true` | 許可 | 利用可能 | 利用可能 |
| `false` | 拒否 | 非表示 | 非表示 |
| 述語関数 | 真なら許可 | 真なら表示 | 真なら表示 |

公開データには `true` を使います。非公開の予約では、ログイン中の利用者から [`context`](../guides/context.md) を作成し、サービスでアクセス権を再確認します。

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

## アクション

エージェントと MCP では変更に承認が必要です。アクションを関数として呼び出すと、既定では直ちに実行されます。

| オプション | 役割 |
| --- | --- |
| `id` | 各アクションに `booking.update` などの固定 ID を付けます。読み取りでは省略できます。 |
| `preview` | 判断する人に変更内容を表示します。 |
| `previewInChat` | モデルからも読み取り専用の見積もりを依頼できるようにします。 |
| `reconcile` | 応答が失われた場合にアクション ID で処理記録を検索します。 |

プレビューのオプションを 1 つ選びます。エージェントと MCP には `reconcile` を指定します。各エージェントと MCP サーバーは、読み取りの ID も含めて重複した ID を拒否します。[アクションの定義](approval.md#define-an-action)と [TypeScript リファレンス](../reference/@agent-inside.core.md#tool)を参照してください。

## 1 つのエンドポイントでプレビューと保存を行う

独自の承認フローを持つフォームでは、サーバー側のコードでプレビューモードを設定します。認証済みの予約をコンテキストとして渡します。クライアントから受け付けるのは入力と任意のハッシュだけです。

```ts
const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

1. ハッシュを省略すると `{preview, hash}` が返ります。概要、変更内容、警告があればその内容を表示します。リビジョンは非公開のままです。
2. 確認後、同じ入力とハッシュを送信します。ハッシュが一致すれば、再度プレビューを生成せずに呼び出しごとに 1 回実行し、検証済みの出力を返します。一致しない場合は新しいプレビューが返ります。プレビューの応答と実行結果の形式は区別できるようにしてください。
3. 書き込む前にサービス側でアクセス権、対象、現在の条件を再確認します。ハッシュの対象はツール ID と検証済みの JSON 入力です。誰でも計算できるため、同意や情報の新しさの証明にはならず、リプレイも防げません。

変更ハンドラーが `{"status":"version_conflict"}` を返すと、直接呼び出しは `{"status":"not_executed"}` だけを返します。レコードを再取得し、改めて判断を求めます。成功時のスキーマは完了した書き込みにだけ適用されます。

プレビューモードでは、ハッシュの計算、プレビュー、実行に同じ正規化済み JSON 入力を使います。キーには文字列を使い、順序が重要な場合は明示的に配列を使います。両方のリクエストで同じ SDK を使ってください。

直接呼び出しでは `enabled` を確認し、入力と実行結果を検証します。SDK が管理するリビジョンやアクション ID は渡されません。承認と重複送信への対応はアプリが担います。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。
