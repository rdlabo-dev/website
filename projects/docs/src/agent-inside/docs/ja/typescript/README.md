---
title: "TypeScript を始める"
sourceRevision: 82e9d7eff84a7d95eed5853b49358d66f63c56bfe96dbc89b355ccdd56caa86c
---

4 人分の夕食代を計算し、`total` をチャットや MCP でも使ってみましょう。

## 自分の関数をラップする

この例では Node.js 24 を使い、コアパッケージと Zod をインストールします。コードを `lookup.mjs` として保存し、`node lookup.mjs` を実行します。

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const price = guests => guests * 5000
const total = tool({
  description: 'Dinner price in yen',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.int(),
  execute: ({ guests }) => price(guests),
})
console.log(await total({ guests: 4 }))
```

**20000** と表示されます。アプリからはモデルを介さずにこの[読み取りツール](../concepts/tools.md)を呼べます。

## チャットで質問する

[Playground でチャットを試してみましょう](https://docs.rdlabo.dev/projects/agent-inside/playground/)。モックモデルなら API キーは不要です。

この検索で有料モデルを使うには、サーバーに `OPENAI_API_KEY` を設定し、検索処理のファイルに次の例を追記します。

`npm install @ai-sdk/openai@4`

```js
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { total } })
const reply = await agent.run('What would dinner for four cost in yen?')
if (reply.finishReason !== 'completed') throw new Error(reply.finishReason)
console.log(reply.text)
```

ファイルを再実行します。回答には 20,000 円と示されるはずです。表現はモデルが決めます。追加の質問をするには `const thread = agent.thread()` で始め、各ターンで `await thread.run(question)` を使います。[エージェントループの仕組み](../concepts/agent-loop.md)を参照してください。[共有ストレージを使う](../concepts/agent-loop.md#choose-a-conversation-lifetime)と、リクエストをまたいでスレッドを開き直せます。

## 同じ検索を MCP で公開する

[元の検索処理](#wrap-your-own-function)から始め、サーバーの読み込み時に有料のモデル呼び出しが発生しないようチャットのブロックを除きます。今回は公開料金なので `enabled: true` を `tool({ ... })` の中に追加します。非公開ツールでは、認証済みの呼び出し元の権限を確認する必要があります。検索処理のファイルにサーバー設定を追記してください。

`npm install @agent-inside/mcp@0.3.0`

```js
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'dinner', version: '1', tools: { total } })
```

`server.handle` を Fetch ハンドラーとしてマウントします。エンドポイントを公開する前に[リクエストを認証](mcp.md)してください。MCP クライアントから `total` を `{"guests": 4}` で呼び出すと 20,000 円が返ります。

## 変更を承認・復旧する

[予約ツール](../../test/booking.ts)から始めます。[変更のプレビュー、承認の依頼、失われた応答の復旧](drafts.md#from-a-question-to-a-confirmed-change)を試しましょう。書き込みの確認にはサービスの処理記録を使います。

## 既存のサーバーを使う

Workers 上の Hono アプリでは、認証済みのルート内にエージェントをマウントします。上記のチャットエージェントでは `app.post('/chat', c => agent.handle(c.req.raw))` を使います。パッケージの `workerd` 条件により Wasm の静的インポートが選択されます。手動でバンドルする場合はこの条件を有効にし、インポートした `.wasm` をコンパイル済みモジュールとして含めます。

POST で JSON を送信します。進捗イベントを受け取るには `text/event-stream` を指定します。ハンドラーは `Accept` の重みを使い、既定では JSON を選択します。どちらの形式も受け入れられない場合はエージェントの実行前に 406 を返します。

## TypeScript のスキーマを再利用する

直接呼び出すツールは非同期を含む [Standard Schema V1](https://standardschema.dev/) のバリデーターに対応します。モデル用のツール、構造化応答、MCP には Standard JSON Schema V1 も実装するスキーマを使ってください。[ArkType の例](../../test/standard.mjs)を参照してください。HTTP ハンドラーには Zod 4.x の 4.5.4 以降が必要です。

ツールの引数はオブジェクトとして定義します。Zod オブジェクトでは厳密なキー検査が維持されます。他のバリデーターでは必要に応じて未宣言フィールドを拒否するようスキーマを設定してください。モデル呼び出しの入力には draft-07、ツールの結果と MCP には draft-2020-12 を使います。出力スキーマを表現できる変換を使い、承認時に元の入力を再検証できるよう、同じ入力には常に同じ結果を返すようにしてください。

## 次のステップ

- [既存フォームで変更案を作成・編集・承認する](drafts.md)
- [モデルへの接続、ファイル、型付き応答](models.md)
- [MCP を保護し、変更を承認する](mcp.md)
- [結果をページ単位で取得し、会話の制限を理解する](../../BUILD.md#paging-and-conversation-limits)
- [HTTP でチャットを提供する](../../BUILD.md#app-http-endpoint)
- [以前の SDK との違い](migration.md)
