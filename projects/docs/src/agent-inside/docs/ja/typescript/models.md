---
title: "モデルと構造化出力"
sourceRevision: f62d173662f042898ea5241aa27ccb73aead8806e5923651f9b33535c44f6067
---

既定ではモデルが呼び出し案のレビューも行います。ツールには関数呼び出しに対応したモデルを選んでください。この例ではサーバーで `OPENAI_API_KEY` を使います。`run` を呼ぶとモデルの利用料金が発生します。

`npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4`

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model })
const reply = await agent.run('Translate "dinner" into Japanese.')
if (reply.finishReason === 'completed') console.log(reply.text)
```

[エージェント](agent.md)の実行とスレッドの実行には同じオプションを指定できます。

## 画像を送信する

アプリから JPEG のバイト列を渡します。画像を受け取れるモデルを選んでください。

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## 型付き応答を要求する

この例では `npm install zod@^4.5.4` で Zod をインストールしてください。

モデルの最終回答には `output` を使います。ツールの結果スキーマはサービスのデータを記述します。幅広いモデルで使えるように、すべてのフィールドを必須とし、追加プロパティを許可しないオブジェクトを使ってください。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

`files` と `output` は同じ呼び出しで併用できます。出力を使う前に中断の有無を確認します。処理記録はサービスから返り、再生成は発生しません。型付き応答が無効な場合は残り予算内で回答だけを 1 回再試行します。無効な回答は保存されません。JSON として有効でも、内容が事実と異なる場合があります。

## 複数のファイルを送信する

画像、音声、文書を順番にまとめて渡します。`File`、型付きの `Blob`、または `{ mediaType, data: Uint8Array, filename? }` を使います。

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。添付ファイルがあるときに AI SDK が未対応機能の警告を出した場合は、ファイルが欠落している可能性があるためターンを停止します。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

## 接続を切り替える

AI SDK の `LanguageModelV4` モデルを使います。

| プロバイダー | 接続 |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `@ai-sdk/anthropic` の関数を `anthropic(id)` として呼び出す |
| Google | `@ai-sdk/google` の関数を `google(id)` として呼び出す |
| OpenRouter | [Playground のプロバイダー](../../playground) |
| Vercel | `ai` の関数を `gateway(id)` として呼び出す |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | 設定済みの互換エンドポイントを使う |

`openai(id)` は Responses API を使います。Chat Completions エンドポイントには `openai.chat(id)` を使います。

対応機能はモデルとエンドポイントによって異なります。[トランスポートのテスト](../../test/providers.mjs)では公式 SDK とローカルの応答を使います。

## 1 ターンだけアプリの情報を渡す

非公開のサービスや権限は `context` に保持します。現在の選択内容をモデルに見せるには、必要な公開フィールドだけを渡します。

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

| 目的 | 渡すもの |
| --- | --- |
| 信頼できるルールをモデルに伝える | `instructions`。例は `"Quote in JPY"` |
| 今回のリクエスト用にデータを共有する | `ephemeral`。現在の店舗情報など |
| `agent.run()` に独自の会話履歴を渡す | `prior`。`[["Dinner?", "How many guests?"]]` のような順序付きのペア |

`instructions` を含む指示はシリアライズ後に 64 KiB 以内に収めます。画面データと過去の会話は合わせて 16 KiB が上限です。ツール定義を含むモデルリクエスト全体も、ファイル添付前の時点で 64 KiB 以内に収める必要があります。生成とレビューの両方からこれらの情報を参照できます。ストレージはフィールドを履歴にコピーしませんが、回答や提案に同じ情報が含まれることがあります。スレッドと HTTP はそれぞれ独自の履歴を使います。`instructions` と `ephemeral` はサーバー側の `handle` 呼び出しで設定します。クライアントのリクエストボディからは設定できません。

## 別のレビュアーを選ぶ

既存の `model` と `tools` を使い、2 つ目のモデルを `reviewer` として渡します。両モデルはターンの予算を共有します。レビュアーには指定された引数の説明が見え、複数ツールを使う検索では許可された他の読み取りの名前とフィールド名も見えます。変更には引き続き人による承認が必要です。Google では `@ai-sdk/google` をインストールします。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

テキストのレビューには判定専用のモデルを使えます。エージェントが質問を渡して回答を検証します。

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript は、選択式の質問に対応し、判定の元の応答を公開する AI SDK v4 の判定モデルを受け付けます。OpenAI、Google、AI Gateway などが該当します。Claude では通常の言語モデルを使ってください。レビューが未完了または拒否された場合、モデルを切り替えずにそのターンを停止します。

既存の TypeScript 接続では次のアダプターも使えます。

| インポート元 | `reviewer` として渡す値 |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` と OpenRouter SDK v1 の Decisions リソースを併用 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Workers AI のバインディングと設定済みのゲートウェイを使う場合は、Responses アダプター用に `@ai-sdk/openai` をインストールします。`workersProvider` を `@agent-inside/core/cloudflare` からインポートし、`workersProvider(env.AI, gatewayId, 'gpt-4.1')` を `model` として渡します。これで OpenAI による生成と Workers Jev によるレビューを組み合わせます。`reviewer` を明示的に指定すると、この選択を上書きします。

選択式の判定サービスは添付ファイルをレビューできません。テキスト専用の判定サービスでツールが 1 つでも見える場合、SDK は生成前にファイル入力を拒否します。ツールを使わないファイル付きの質問は可能です。渡す形式すべてに対応したレビュアーを選んでください。独自の接続では AI SDK の `doGenerate` メソッドを実装します。
