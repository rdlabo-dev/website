---
title: "Cloudflare AI"
sourceRevision: f316611107f363359f60bba321389dce52f4d956c365bdf7d4a52cdbd1a721c5
---

[空席検索](../README.md#ask-about-a-table)の `tools` と Worker の AI バインディングを組み合わせます。

## バインディングを直接使用する

Workersという接続をエージェントモデルとして使用してください。Workers AIバインディング用の`zod@^4.5.4`をインストールしてください。これにより、AI SDKなしの状態で、プロバイダーの応答が正しいかどうかが確認できます。Workerの`AI`のバインディングと`GATEWAY_ID`を設定してください。その後、ゲートウェイ上でJevを有効にしてください。バインディングハンドルの分類、生成、およびレビューを行います。

```js
import { createAgent } from '@agent-inside/core';
import { workersProvider } from '@agent-inside/core/cloudflare';

// 認証後の Worker ハンドラー内で env が利用できる場所に記述します。
const model = workersProvider(env.AI, env.GATEWAY_ID);
const agent = createAgent({ model, tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens);
```

インポートされたコードは、モジュール内に保持しておき、実行例はハンドラ内で実行してください。サンプルとして示されている場所の代わりに、正式に認可されたサービスを使用し、フォローアップの際には[ストアのスコープ設定](../conversations.md#continue-a-thread)を使用してください。表示する場合は、`turn.text`を使用してください。[アクションの応答](../conversations.md#actions-and-existing-tools)を設定して、正常に書き込みが行われるようにします。

AI SDKの依存関係を完全に回避するには、[直接の作業担当者](../../../examples/typescript/worker.mjs)を使用し、`createAgent`とZodを使用してください。レストランアプリは同じ Workers トランスポートで [カスタムリクエストスキーマおよび、範囲限定された読み取り処理](../tools.md#define-tools-that-share-a-scope) を使用します。

直接のプリセットでは、`gpt-6-luna`、`gpt-6.1-terra`、`gpt-6.2-astra`が使用されます。あなたのゲートウェイは、選択されたモデルにアクセスできる必要があります。`openai/`のプレフィックスがないIDを使用して、任意の階層を`models: { routine: 'your-model-id' }`でオーバーライドしてください。カスタムのリクエストボディについては、[画面の例](../screen.md#use-a-custom-request-and-propose-screen-actions)を使用してください。デフォルトの出力制限は、通常の場合では1,200個のトークン、その他のレベルでは2,400個のトークンです。必要に応じて、`maxOutputTokens`をオーバーライドするか、または`settings`ごとに値を設定してください。

そのレストラン向けのアプリは、定められた締め切りを無事に通過しました。また、会員資格を確認した後、プライベートな情報も処理されました。コアは、JSONの処理、ストリーミング処理、チェックポイントの配信を行います。このアプリは、受け入れ可能なHTTP形式を選択し、アプリケーションのエラーを処理します。分類、再試行、レビュー、要約の更新を 1 回の月次予算枠の予約でまかないます。

## Hono でハンドラーを使う

既存のHono Workerで、エントリーポイントの横に[worker.mjs](../../../examples/typescript/worker.mjs)をコピーしてください。Coreと`zod@^4.5.4`をインストールし、上記の直接バインディングを設定してください。認証ミドルウェアの後で、このルートを登録してください。ミドルウェアは、`readStock`を、現在のユーザーとショップに限定された関数として設定する必要があります。リクエストのボディを未読のままにしておきます。

```js
import { answerStock } from './worker.mjs';

app.post('/stock', (c) => answerStock(c.env, c.req.raw, c.get('readStock')));
```

JSONのPOSTメッセージを`{"message":"How many red bottles?"}`と共に送信し、成功した場合は`data.message`を読んでください。ライブルートでは、Workers AIが使用されています。`npm ci`の後に、リポジトリのルートからハンドラをオフライン状態にするには、`node --test sdk/typescript/core/test/worker.test.mjs`を実行してください。このテストでは、偽のバインディングを使用し、無効なコールIDがインベントリの読み取りを妨げるかどうかを確認しています。

## HTTP 認証情報を使用する場合

このワーカーは、[Jev](https://developers.cloudflare.com/ai/models/typesafe/jev-1.14.0/)および[Workers AI Chat Completions エンドポイント](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)を利用して、回答を生成しています。AI SDKのプロバイダーが、そのワイヤーフォーマットを処理しています。このパスでは、bindingとHTTPの認証情報の両方が使用されています。[レストラン向けのアプリ](#direct-binding)では、このバインド機能を両方の場合に使用しています。

## Worker の設定

Coreをインストールし、ホストに必要な依存関係も同時にインストールしてください。

```sh
npm install @agent-inside/core 'ai@^6.0.191' 'zod@^4.5.4' @ai-sdk/openai-compatible@2.0.96
```

Workerの`wrangler.toml`に、このバインディングを追加してください。

```toml
[ai]
binding = "AI"
```

ワーカー環境において、`ACCOUNT_ID`と`GATEWAY_ID`を設定してください。`AI_TOKEN`を、WorkersのAIアクセス権を持つワーカーシークレットとして設定してください。ゲートウェイでJevを有効にし、`ROUTINE_MODEL`、`REASONING_MODEL`、`ADVANCED_MODEL`の中から3つの利用可能なツール呼び出しモデルのIDを選択してください。例えば、[Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/)は関数の呼び出しをサポートしています。

## アプリケーションコード

`ask`を、認証されたハンドラー内で、権限を持つツールや、耐久性のあるストレージ、そして信頼できるセッションを用いて呼び出してください。成功したターン後、戻ってきた`threadId`をそのセッション内に保持しておきます。

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { workersJev } from '@agent-inside/core/cloudflare';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export function ask(env, question, storage, session, tools) {
  const chat = createOpenAICompatible({
    name: 'workers-ai',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/ai/v1`,
    apiKey: env.AI_TOKEN,
  });
  const agent = createAgent({
    model: aiSdk({ model: chat, jev: workersJev(env.AI, env.GATEWAY_ID) }, {
      routine: env.ROUTINE_MODEL,
      reasoning: env.REASONING_MODEL,
      advanced: env.ADVANCED_MODEL,
    }),
    tools,
    storage,
  });
  return agent.run(question, { scope: [session.tenantId, session.userId], threadId: session.threadId });
}
```

バインディングヘルパーは`typesafe/jev-1.14.0`を呼び出し、使用状況を正規化します。これにより、ゲートウェイのログやキャッシュ機能が無効になります。また、リクエストのタイムアウト時間を1,800ミリ秒に設定します。利用できない分類方法を選択して、推論を行います。利用できないレビューでは、どんな行動や回答も承認することはできません。実行時には、まずレスポンスコストを読み取ります。もし、そのゲートウェイが存在しない場合は、レスポンスにログIDが含まれている場合、またはバインディングがルックアップ機能をサポートしている場合には、150ミリ秒間待機します。これは、ログ記録を行うことはできません。もし、どの金額も利用できない場合は、オプションの[料金](../usage.md#usage-and-cost)を使って、Jevおよび各回答モデルに対する推定値を得ることができます。完全な分解を行わなくても、`usage.cost`は`null`に等しい。
