---
title: "カスタムリクエストと画面操作の提案"
sourceRevision: 56f2dc8e4d92f361e044f61732885d0bf5dda2b788906ebe10caa22ea3954331
---

## カタログを一度だけ登録する

[チャットと MCP](tools.md#restrict-a-screen-to-the-current-shop) で同じツールを再利用します。[在庫の例](../../examples/typescript/screen.mjs)は `{"message":"How many red bottles?"}` を含む JSON の POST を受け付けます。呼び出し元を認証し、認可済みの店舗サービスを呼び出しごとに `context` として渡します。

## カスタムリクエスト

別形式の本文を使う場合、HTTP ハンドラーでサイズ制限を適用し JSON を解析します。アプリの入力スキーマで一度だけ検証します。例えば Zod なら `const input = await schema.safeParseAsync(body)` を使います。無効な入力には HTTP 400 を返します。`input.data.message` を `run` に渡し、リクエストのシグナルも転送します。アクセス権と利用可能なコントロールは信頼できるアプリの状態から導出します。

## 任意の制御項目

`screenStep` を使うには `zod@^4.5.4` をインストールします。表示中のコントロールをモデルに渡し、同じリストで提案を検証します。

```ts
import { createAgent } from '@agent-inside/core';
import { screenStep } from '@agent-inside/core/context/schema';

const agent = createAgent({ model, tools });
const controls = [{ id: 1, kind: 'open', label: 'Reservation' }] as const;
const turn = await agent.run(request, {
  context: session.shop,
  ephemeral: { controls: [...controls] },
  output: screenStep(controls),
});
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

表示中の入力欄の編集または 1 つのアクションを提案できます。コントロールがなければフィールドは空、アクションは null の場合だけ有効です。アプリで提案を表示し、送信時にアクセス権と値を再確認します。

## レストランアプリでの構造化された応答

予約カードには[型付き出力](structured.md)を使います。予約の書き込みはアプリの通常の承認と検証を経て行います。

## 独自の HTTP 通信方式を使う

JSON とストリーミング応答は [HTTP ガイド](http.md)を参照してください。カードをシリアライズする前に未完了のターンを処理します。

## 選択したレコードに基づいて回答する

アクセスを確認してから選択レコードを読み込みます。`ephemeral` にはモデルが参照してよいフィールドだけを渡します。非公開サービスは `context` に保持します。ツールの対象をそのレコードに限定する場合は、ホストで認可済みサービスをそのレコードに紐付けます。
