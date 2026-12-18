---
title: "接続先を選ぶ"
sourceRevision: 38062eed6a5433929917a4f9107f6c50cb9ddbfc501f8a1d635dd6c76a35f305
---

モデルを切り替えても[空席検索](../README.md#ask-about-a-table)はそのまま使えます。サーバーで利用中の接続方式を選んでください。

もしエンドポイントが強制的な関数選択機能をサポートしている場合は、[direct Chat Completions アダプター](chat-completions.md)から始めてください。また、`parallel_tool_calls`も同様です。もし、アプリ内で既にAI SDKモデルが使用されている場合は、そのまま使用し、[AI SDK アダプター](#ai-sdk)を使うようにしてください。どちらの道を選んでも、同じアプリケーションツールを使用できます。

| 実装 | 回答モデル | 分類とレビュー (Jev) |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| [Chat Completions](chat-completions.md) | OpenAIと互換性のあるテキストモデル | 同じエンドポイントや別のエンドポイントで、別々の関数呼び出しを行うこと |
| [AI SDK](#ai-sdk) | 1つ以上の、互換性のあるツール呼び出しモデル | `aiSdkDecisions(model)`、またはあなたの決定関数 |
| [OpenRouter](openrouter.md) | OpenRouter AI SDK プロバイダー | `openRouterJev(client.alpha.decisions)` |
| [Vercel AI Gateway](vercel.md) | AI SDK Gateway | `typesafe-ai/jev` を使った Gateway Decisions |
| [Cloudflare AI](cloudflare.md) | Workers AI バインディング | `workersJev(env.AI, env.GATEWAY_ID)` |

このルートエントリは、AI SDKやZodを含まない直接のプロバイダーを受け入れます。AI SDK モデルが 1 つの場合は、`@agent-inside/core/ai-sdk` から `aiSdk` をインポートします。ルートファクトリーと、同じアプリケーションツールを維持しておきます。コアには、Cloudflareの実行時やOpenRouterのクライアントは必要ありません。

1つのモデルで、分類、生成、レビューといった機能をすべて処理することができます。短い回答でさえ、3つのモデルリクエストが必要になることもあります。AI SDKのプリセットには、構造化された意思決定を行うことができるモデルが必要です。カスタムの`defineProvider`は、`generate`とモデルの機能のみが必要です。デフォルトの決定アダプターは、`decide`という名前の単一の関数を呼び出します。分類とレビューに専用のサービスを使う場合は `decide` を明示的に指定します。直接実行する場合でも、テキストによる返信を行う際には、関数の呼び出しが必要です。読み取りとして宣言されているツールのみが、必須の検索対象となります。もし、どれも利用できない場合は、次の世代が生まれる前に、そのプロセスは停止します。

## 共通の動作

直接接続を行う場合は、ルートで`createAgent({ model, tools })`を使用し、その他の場合は`aiSdk(...)`を使用してください。すべてのプリセットにおいて、`tool({ kind: ToolKind.Read, ... })`、`ToolKind.Action`、または`ToolKind.Proposal`をレジストリツールで登録してください。`thread.run(message)`を使用し、`turn.text`、`turn.usage`、`turn.trace`を各プロバイダーで読み取ります。[スコープ付きスレッド](../conversations.md#continue-a-thread)を使用して、永続性を確保してください。単純な`budget: { limitTokens, usedTokens }`は、どのプリセットでも正常に動作します。

ルートAPIは、`agent.run`と`thread.run`の両方において、`text`という文字列を返します。両方の輸送手段は、[アクションの応答](../conversations.md#actions-and-existing-tools)を直接戻します。[型付きの応答](../structured.md)を使用して、アプリケーション固有の結果を得ることができます。

## 通信方式による違い

|                       | AI SDKモデル、OpenRouter、Vercel | 直接のWorkers結合 |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| アプリケーション・ツール | Core `tool` と宣言してください。 | `ToolKind`を使って、その操作を宣言します。 |
| 予約 | `maxTurnTokens` を使う `reservedTokens` | `maxOutputTokens` を使う `reservedResponseTokens` |

AI SDKがないプロジェクトの場合は、[SDKフリーのワーカーハンドラー](../../../examples/typescript/worker.mjs)を使用してください。カタログを絞り込むために、[allowedTools](../http.md#per-user-tool-permissions)回のランを実行します。UIの提案や、各スクリーンでの表示の際には、[画面用のプラン](../screen.md)を使用してください。

## AI SDK

まず、ツール呼び出しと構造化出力に対応した AI SDK モデルを 1 つ使います。3つの層すべてで、ルーティングやレビューのために同じインスタンスを使用してください。各段階でそれぞれ課金対象の呼び出しが発生します。

```ts
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import type { LanguageModel } from 'ai';
import { z } from 'zod';

export function connect(languageModel: LanguageModel, count: (sku: string) => number) {
  const model = aiSdk(languageModel);
  const tools = {
    stock: tool({
      kind: ToolKind.Read,
      description: 'Check stock by SKU',
      inputSchema: z.object({ sku: z.string() }),
      outputSchema: z.number().int(),
      execute: ({ sku }) => count(sku),
    }),
  };
  return createAgent({ model, tools });
}
```

モデルの構築やそのインポートを置き換えることで、直接接続に切り替えることができます。同じカタログ、認証、承認の保存方法を維持してください。Direct `reviewer` および `models` のオーバーレイは、直接接続にのみ適用されます。

ホストされているツールの場合、カスタムの階層やOpenRouterおよびVercelのプリセットを使用するには、`createAgent({ model: aiSdk(provider), tools })`を使用してください。例えば、プロバイダーは`{ models: { routine, reasoning, advanced }, jev: aiSdkDecisions(reviewer) }`を提供することができます。能力や実際のレートに応じて、適切なモデルを選びましょう。`routine`に、最も安価で適したモデルを置いてください。OpenRouterは、デフォルトでモデルカタログを読み取ります。`openRouter(key, { pricing: false })`を指定すると、カタログリクエストをスキップできます。もしカタログが利用できない場合や、1秒以上かかる場合は、実行時には手動で設定された料金が使用され、それ以外の場合は、設定されている順序が維持されます。

AI SDKアダプターは、ルーティング決定に対する信頼性を求めています。欠落しているスコアの場合、どのルーチンを選択しても、特定の読み取り結果を得ることはできません。レビューは、常に明確なものです。

独自の Jev 接続は `{ state, questions }` と任意の第 2 引数 `AbortSignal` を受け取り、`{ answers, tokens }` に必要に応じてモデル、入出力の計測値、費用を含めて返します。正常に動作する設定については、リンク先のプロバイダーの例を参照してください。

### Workers のリクエスト期限

構造化されたWorkers AIプロバイダーについては、`workersProvider(ai, gatewayId, { deadlineMs: 100_000 })`は、各プロバイダーとの接続ごとに新しい締切を設定します。分類と生成は、残りの割り当てを共有します。各生成には引き続き呼び出しごとの `timeoutMs` による上限が適用されます。相対的な時間を使用するか、絶対的な時間を使用してください。`deadline`ゲートウェイのタイムアウトによって、アプリケーションツールがキャンセルされることはありません。

## 独自のモデルサービスに接続する

`@agent-inside/core/provider`から`defineProvider`を使用して、決定関数やツール呼び出しモデルを定義してください。そのアダプターエントリには、SDKの依存関係はありません。

```ts
const model = defineProvider({
  models: 'inventory-model',
  capabilities: { 'inventory-model': { tools: true, maxOutputTokens: true } },
  decide,
  generate,
});
const agent = createAgent({ model, tools });
```

`decide(input, signal)`は、提供されたルーティングおよびレビューに関する質問に答えています。`generate(query)`は、選択されたモデルを受け取ります。また、`input`内のメッセージや、ツールの宣言、およびオプションとして必要なツール名、そしてキャンセルシグナルも受け取ります。パースされた引数を含む返信メッセージを送信し、両方のパスでのトークンの使用状況を報告します。`query.maxOutputTokens` が指定された場合は必ず適用します。

階層的なルーティングの場合、`models: { routine, reasoning, advanced }`を渡し、各モデルIDに対する機能を宣言します。実行時には、分類を行う前に、再試行やサマリーの処理のために、トレーニング層を次の有能な層に昇格させます。高度なレベルのサービスでは、必ずツールをサポートする必要があります。なぜなら、最終的な回答自体もツールを使用しているからです。もし、明示的な出力制限を実施できない場合、その実行は推論の前に却下されます。

## AI SDK モデルの添付ファイル

各モデルで受け入れられるMIMEタイプと、合計的なバイト数の制限を宣言してください。SDKが報告したモデルIDを使用してください。各プロバイダー間で、IDを一意に保つようにしてください。

```ts
const agent = createAgent({
  model: aiSdk({
    models: { routine: small, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
  }),
});

const result = await agent.run({
  content: [
    { type: 'text', text: 'Describe the label.' },
    { type: 'image', mediaType: 'image/png', data: pngBytes },
  ],
});
```

画像、音声、ファイルの各部分には、信頼性が確認されたバイトデータを使用してください。`Uint8Array`ホストは、ファイルが宣言されているMIMEタイプと一致しているかを確認します。各リクエストでは、最大32個のパートと、10 MiBのバイナリデータを受け入れることができます。依然として、プロバイダーによるプルンプントの制限が適用されます。もし、どのモデルもすべてのアタッチメントを受け入れない場合、リクエストは履歴を読み込む前に却下されます。添付ファイルが含まれるリクエストの場合、SDK `unsupported`という警告が出ることはありません。使用状況は依然として重要です。実行時には、プロバイダーが独自の警告ラベルを選択するため、その答えや提案された操作は無視されてしまいます。もし、難易度が利用可能なレベルを超える場合、生成は停止します。

デフォルトでは、バイトは生成モデルにのみ送信されます。テキストのレビュアーは、その内容の関連性や業務上の根拠を確認することができますが、文字起こしや視覚的な観察結果を確認することはできません。会話の履歴には、プレースホルダや、機密情報を含む回答が残ります。再度、添付ファイルを送信して、再び検査を行ってもらいましょう。回復のためには、[アーティファクトの保存場所](../execution.md#durable-attachments)を設定してください。

### 画像と音声をレビューする

文字起こし、画像から得た情報、操作の提案を元の入力と照合するには、信頼できる別のレビュー担当を明示的に有効にします。受け入れられるMIMEタイプや、合計のバイト数を、生成の過程とは無関係に宣言することができます。

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk, aiSdkDecisions } from '@agent-inside/core/ai-sdk';

const agent = createAgent({
  model: aiSdk({
    models: { routine: vision, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
    reviewMedia: {
      mediaTypes: ['image/png'],
      maxBytes: 500_000,
      decide: aiSdkDecisions(trustedReviewer),
    },
  }),
});
```

各提案の審査の際には、再度添付ファイルを送信することができます。元の入力データと、レビュー用の証拠を両方受け取る権限を持つサービスのみを設定してください。カスタムの決定コールバックでは、`input.media`に新しい順序付けされたコピーが渡されます。その中には、テキスト部分も含まれています。分類、コンパクト化、およびテキストのみ表示の処理では、依然として`jev`を使用しています。レビューによって、その操作が却下されることもあります。書き込みを行うためには、承認とアプリケーションの許可が必要です。

有効にすると、メディアレビューでは、すべての添付ファイルが、認められた画像や音声クリップでなければなりません。ファイルの形式がサポートされていない、MIMEタイプが適切でない、またはバイト数が過度に多い場合、リクエストは拒否されます。SDKにサポートされていない警告が発生したため、判定結果が無効になりました。ただし、使用可能な部分は引き続き有効です。この操作は、テキストのみを扱うフォールバック状態では実行できません。

カスタムレビューチャネル用に、`@agent-inside/core/ai-sdk`から`satisfies ModelProvider`を使用してプロバイダを宣言します。そうすることで、TypeScriptが決定の入力値やシグナルを推測できます。

## 添付ファイルへの対応を確認する

ビルが建った後、`node --test sdk/typescript/core/test/media-providers.test.mjs`を実行してください。これにより、OpenAI ChatやResponses、Gemini、Vertex Express、Anthropic、そしてOpenRouterからのシリアル化されたリクエストが、オフラインでのトランスポートを通じて確認されます。JPEG、PNG、順序付きのペア、アクションや回答のレビュー、そして無効なレビュー後に実行を拒否するという機能も含まれています。WAVチェックは、Chat、Gemini、Vertex、そしてOpenRouterを対象としています。バイトを受け入れるアダプターは、特定のモデルの機能を確立するものではありません。

**有料**のオプトインチェックの場合、同じアイテムの2つの合成された青色の画像を用意してください。画像入力、ツールの呼び出し、および構造化されたレビューに対応するように設定されたモデルを提供します。プロバイダーの利用額上限を守り、各ケースを個別に実行してください。

```js
import { readFile } from 'node:fs/promises';
import { checkLabels } from './eval/media.mjs';

const jpg = { mediaType: 'image/jpeg', data: await readFile('blue.jpg') };
const png = { mediaType: 'image/png', data: await readFile('blue.png') };
for (const images of [[jpg], [png], [jpg, png]]) {
  console.log(await checkLabels(model, images));
}
```

このチェックでは、青色の色を正確に1回だけ照合する必要があり、最終的な数値は17です。複数の画像がある場合、それらが異なる製品を表示しているのか、それとも同じ製品の異なる側面を表示しているのかを判断してください。単に実行しただけでは、正しい結果を得ることはできません。
