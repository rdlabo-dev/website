---
title: "ツール · TypeScript"
sourceRevision: 4db8e282918199c2c4a378eec2d61e690b34b36d3256ada46b07eb5ba02a0738
---

読み取りツールは直接呼び出せる関数です。別の呼び出し元から使えるようにするには、同じ関数を[エージェント](agent.md)や [MCP サーバー](mcp.md)に渡します。

```sh
npm install @agent-inside/core zod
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

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview: false` を設定します。

| オプション | 役割 |
| --- | --- |
| `id` | アクションごとに `booking.update` などの固定 ID を付けます。読み取りでは省略できます。 |
| `preview` | 判断する本人に変更内容を表示します。 |

見積もりには料金を返す読み取りを登録します。エージェントや MCP サーバーは、読み取りの ID も含めて ID の重複を拒否します。[アクションの定義](approval.md#define-an-action)と [TypeScript リファレンス](../reference/@agent-inside.core.md#tool)を参照してください。

## 承認を求める

[モデルを使わずにフォームを送信](approval.md#request-approval-from-a-form)するか、[チャットを使います](approval.md#request-approval-from-chat)。どちらも同じ[確認と復旧の手順](approval.md#confirm-or-decline)を使います。

プレビューでは、空白以外の文字を含む `summary` と非公開の `revision`、空でない `changes` オブジェクトを返します。任意の `warnings` は文字列の配列です。シリアライズ後のプレビューは 16 KiB 以内に収めます。

引数は JSON で送ります。スキーマによる変換では、有効な `Date` または通常の JSON 値を返せます。SDK は元の入力を保存し、承認時に再検証します。同じ入力からは常に同じ変換結果が得られるようにし、重要な条件はすべてリビジョンに紐付けてください。

直接の読み取りとアクションは `{ context, logger, signal }` を受け取ります。読み取りとプレビューには、利用可能な場合、呼び出し元のシグナルが渡されます。承認済みの書き込みが始まると、呼び出し元が切断しても SDK は結果の記録を完了します。

### バージョンの競合

リビジョンが変わり、何も書き込まなかった場合は `{"status":"version_conflict"}` を返します。呼び出し元には `{"status":"not_executed"}` が返ります。新しいプレビューを取得し、改めて確認を求めます。

即時実行では承認済みのリビジョンやアクション ID は渡されません。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。
