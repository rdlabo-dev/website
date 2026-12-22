---
title: "ツール · TypeScript"
sourceRevision: dfede8deb89e8df7b33c924b59ef408f2a2bdec688e10345620b8ad766a7f4a5
---

読み取りツールは直接呼び出すほか、[エージェント](agent.md)に呼び出させたり、[MCP](mcp.md) で公開したりできます。この例は Node.js 24 と Zod で動作します。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

## 読み取り

このコードを `lookup.mjs` として保存し、`node lookup.mjs` を実行します。モデルも認証情報も不要です。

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

## コンテキストと権限

MCP では `enabled` を明示的に指定します。`enabled: true` は公開データに限って使います。非公開の `booking` ツールでは `enabled: (ctx: Context) => ctx.allowed` を指定し、ログイン中の呼び出し元のコンテキストを別に渡します。

```ts
await booking({}, { context })
```

認証済みリクエストからコンテキストを作成します。その中のサービスクライアントが実行できる操作を許可されたものに限定し、実行時にもアクセス権を確認します。[非公開の予約の例](../../test/tools.ts)を参照してください。

## スキーマ

`inputSchema` は引数のオブジェクトを検証します。`outputSchema` は公開する結果を定義します。データを返す前に非公開のフィールドを除外してください。

直接呼び出す場合は [Standard Schema V1](https://standardschema.dev/) の非同期バリデーターを使えます。モデル用のツール、構造化応答、MCP には Standard JSON Schema V1 も必要です。`agent.handle` と `agent.run` は同じスキーマを使います。[ArkType を使った HTTP の例](../../test/standard.mjs)を参照してください。

Zod オブジェクトでは厳密なキー検査が維持されます。他のバリデーターでは必要に応じて未宣言フィールドを拒否するように設定してください。モデルの入力には draft-07、結果と MCP には draft-2020-12 を使います。出力スキーマを表現できる変換を使い、承認時に入力を再検証できるよう、同じ入力には常に同じ結果を返すようにしてください。

## アクション

変更には人による承認が必要です。確認だけに使う場合は `preview`、読み取り専用の見積もりをチャットで共有する場合は `previewInChat` を使います。コミット時に承認済みのリビジョンを確認します。結果が不明な書き込みをアクション ID で照合できるよう `reconcile` を用意します。

[承認と復旧](drafts.md) · [TypeScript リファレンス](../api/@agent-inside.core.md#tool)
