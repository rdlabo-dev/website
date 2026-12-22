---
title: "ツール · TypeScript"
sourceRevision: 9c92c77219aa432c7bf81ff86ca1431ae59be9f84f57f6782b4afd8222b5b226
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

読み取りはデータを返します。アクションは変更を提案し、承認を待ちます。

| オプション | 役割 |
| --- | --- |
| `preview` | 判断する人に変更内容を表示します。 |
| `previewInChat` | モデルからも読み取り専用の見積もりを依頼できるようにします。 |
| `reconcile` | 応答が失われた場合にアクション ID で処理記録を検索します。 |

プレビューのオプションを 1 つ選び、`reconcile` を指定します。[アクションの定義](approval.md#define-an-action)と [TypeScript リファレンス](../reference/@agent-inside.core.md#tool)を参照してください。
