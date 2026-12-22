---
title: "HTTP"
sourceRevision: 26a7412ef317111534f65ed6901fccd50298d5f267e124f4a7e18c38f4bbbf5f
---

新しい質問、追加の質問、判断、失われた応答の復旧依頼を 1 つの認証済み POST ルートで処理します。リクエストをまたいでスレッドを開き直すにはストレージを使います。

アプリは呼び出し元を認証し、CSRF 対策を行い、各スレッドへのアクセスを読み込み前に認可します。`context` はサーバー側で組み立てます。

## TypeScript

認証済みのルートから Fetch の応答を返します。たとえば Hono ではミドルウェアから渡されるコンテキストを使います。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

Workers ではパッケージの `workerd` 条件により Wasm の静的インポートが選択されます。手動でバンドルする場合はこの条件を有効にし、インポートした `.wasm` をコンパイル済みモジュールとして含めます。

## Python

認証済みの ASGI HTTP ルート内で、リクエストと呼び出し元のコンテキストをエージェントに渡します。

```python
await agent.handle(scope, receive, send, context=context)
```

JSON とストリーミングの応答については [ASGI の例](../../test/app_http.py)を参照してください。

## リクエスト

`Content-Type: application/json` を設定します。UTF-8 の JSON を 64 KiB 以内で送信します。ボディが上限を超えると 413 が返ります。メッセージが無効な場合はストリーミング開始前に 400 が返ります。以下のフィールドだけを使い、UUID は変更せずに送り返してください。両 SDK とも JavaScript の `String.trim()` と同様に質問の前後の空白を取り除き、空の質問を拒否します。

| リクエスト | JSON ボディ |
| --- | --- |
| 質問 | `{ "question": "A table for four?" }` |
| 続行 | `{ "threadId": "...", "question": "How about six?" }` |
| 復元 | `{ "threadId": "...", "restore": true }` |
| 判断 | `{ "threadId": "...", "actionId": "...", "approved": true }` |

判断はそれぞれ画面に表示された提案に結び付けます。クライアントはコンテキストや支出上限を指定できません。

## 応答

ストレージを使わない読み取りでは、回答と終了理由だけが返ることがあります。

```json
{"finishReason":"completed","text":"19:00"}
```

ストレージがある場合、`handle` は読み取りでもスレッドの保存後に `threadId` を返します。追加の質問にはその ID を添えます。最初のターンが保存前に停止した場合は、再試行時に ID を省略してください。

### 承認待ち

`interrupt` をすべて表示し、トップレベルの `actionId` を判断用に保持します。次の [ASGI の例](../../test/app_http.py)では ID を短縮しています。

```json
{
  "finishReason": "interrupted",
  "text": null,
  "threadId": "...",
  "totalTokens": 8,
  "actionId": "...",
  "interrupt": {
    "summary": "Seats?",
    "changes": { "guests": 4 },
    "expiresAt": 1797927492855
  }
}
```

### 承認後

`actionStatus` で書き込みの成否を確認できます。JSON と SSE に `actionId` が含まれるのは判断待ちの間だけです。

```json
{
  "finishReason": "completed",
  "text": "Reserved 4",
  "threadId": "...",
  "totalTokens": 0,
  "actionStatus": "completed"
}
```

## ストリーミング

`text/event-stream` を指定すると進捗イベントに続いて結果が返ります。ハンドラーは `Accept` の重みを考慮し、既定では JSON を選びます。どちらの形式も受け入れられない場合はエージェントの実行前に 406 を返します。

切断するとクライアントの応答待ちが終了します。Fetch では実行依頼前にキャンセルすると書き込みを防げます。実行開始後はサーバーが引き続き処理記録を保存します。別の変更を提案する前に[結果が不明な書き込みを復元](../concepts/recovery.md)してください。

## 制限

ランタイムは質問を 16 KiB 以内、シリアライズ後のモデルリクエストをファイル添付前の時点で 64 KiB 以内に制限します。添付ファイルの制限はホストで適用します。[リクエストのコンテキスト](context.md#limits)を参照してください。

ホストはリクエストごとに `tokenBudget` または `token_budget` を設定できます。プロバイダーが使用量を提供すると SDK は `totalTokens` または `total_tokens` で報告します。生成とレビューを毎回集計します。予算を設定している場合、予算を使い切ったときや、プロバイダーのトークン数が欠落、負数、小数、安全な整数の範囲外のいずれかだったときは、次のモデルリクエストを停止します。1 回の応答が残りの予算を超えることはあります。
