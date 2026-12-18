---
title: "テキストと添付ファイルを送信する"
sourceRevision: ca295b2e9655d24578d5d9ceebe7f95b88fd77776eeb2576dd7fd018e96cb214
---

スタッフがワインラベルを撮影し、アシスタントに読み取りを依頼する例です。写真と質問をまとめて[エンドポイント](http.md)に送信します。

JSON での応答や進捗のストリーミングには `createAgentClient` を使います。文字列の場合は JSON リクエストの形式 `{ message, ...context }` を保持します。テキストだけのパーツは改行で連結して 1 つの文字列にします。画像、音声、ファイルが含まれるとマルチパートに切り替わります。境界文字列は Fetch が設定します。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/agent' });
const reply = await client.send({
  content: [
    { type: 'text', text: 'Read the label.' },
    { type: 'image', mediaType: 'image/png', data: new Uint8Array(await file.arrayBuffer()) },
  ],
});
```

独自のエンドポイントでは `@agent-inside/core` の `readAgentRequest` を使います。Fetch の `Request` を一度だけ読み、`{ message, context }` を返します。添付ファイルを検証してから `message` を `agent.run` に渡します。`context` は信頼できないアプリ入力として扱い、想定したフィールドだけを取り出します。ユーザーの識別情報、権限、課金スコープは認証済みのサーバーセッションから取得してください。

解析の前に認証とリクエスト全体のサイズ制限を行います。Fetch はマルチパートの本文をバッファーに保持します。デコーダーは[添付ファイルの制限](providers/README.md)を確認し、各ファイルを宣言された MIME タイプと照合します。サーバー側で実際のバイト列も検証してください。JSON の `body` フィールドには、バイナリデータを除いた `message.content` パーツが順番に入ります。各バイナリパーツにはファイルフィールド `part-N` が対応します。N はテキストを含む全パーツの 0 始まりのインデックスです。

ローカル履歴を使う場合、`history.prepare` は添付ファイルごとに `[image attachment]` などのプレースホルダーを挿入したテキストを受け取ります。戻り値の本文から残りのリクエストフィールドを取得します。クライアントは `message` で元のパーツを送信します。アプリのコンテキストや履歴にバイト列を残さないでください。後で内容を確認するには、再度ファイルが必要です。実行を中断した場合については[添付ファイルの永続化](execution.md#durable-attachments)を参照してください。
