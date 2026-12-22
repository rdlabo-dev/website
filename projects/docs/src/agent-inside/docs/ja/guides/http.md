---
title: "HTTP 経由のチャット"
sourceRevision: 1d29d093f5a4c648c1846a2acbb6c91990e162ada15a698c81412e6a83a5e960
---

認証済みの 1 つの POST ルートで、新しい質問、追加の質問、判断、失われた応答の復旧リクエストを扱います。複数のリクエストにまたがって会話を続けるには、[TypeScript](../typescript/approval.md#thread-storage) または [Python](../python/approval.md#thread-storage) でスレッドのストレージを設定します。

アプリは呼び出し元を認証し、CSRF 対策を行い、各スレッドへのアクセスを読み込み前に認可します。`context` はサーバー側で組み立てます。

## TypeScript

認証済みのルートから Fetch の応答を返します。たとえば Hono ではミドルウェアから渡されるコンテキストを使います。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

JSON 応答の場合、処理の振り分け前や振り分け中に Fetch リクエストが中止されると、シグナルの中止理由で Promise が拒否されることがあります。書き込みを再試行する前に保留中のアクションを復元してください。

Workers ではパッケージの `workerd` 条件により Wasm の静的インポートが選択されます。手動でバンドルする場合はこの条件を有効にし、インポートした `.wasm` をコンパイル済みモジュールとして含めます。

## Python

認証済みの ASGI HTTP ルート内で、リクエストと呼び出し元のコンテキストをエージェントに渡します。

```python
await agent.handle(scope, receive, send, context=context)
```

JSON とストリーミングの応答については [ASGI の例](../../test/app_http.py)を参照してください。

## リクエスト

`Content-Type: application/json` を設定し、64 KiB 以内の UTF-8 エンコードの JSON を送信します。以下のフィールドだけを使い、UUID は変更せず返してください。両 SDK は JavaScript の `String.trim()` と同様に質問の前後の空白を取り除き、空の質問を拒否します。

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

## HTTP ステータスコード

HTTP 200 でも `finishReason` を確認してください。ターンは承認待ちで一時停止したり、エラーで終了したりすることがあります。リクエストの検証はストリーミング開始前に行われます。

| ステータス | 意味 | 対象 |
| --- | --- | --- |
| 400 | JSON またはメッセージのフィールドが不正（空の質問を含む） | JSON と SSE |
| 405 | POST 以外のメソッド | JSON と SSE |
| 406 | `Accept` が JSON も SSE も許可していない | JSON と SSE |
| 409 | `thread_conflict` | JSON |
| 413 | ボディが 64 KiB を超過 | JSON と SSE |
| 415 | 未対応の `Content-Type` | JSON と SSE |
| 429 | ランタイムの制限（`limit`） | JSON |
| 500 | 処理の振り分け時に捕捉されなかったエラー | JSON |

この表のうち JSON ボディを含むのは 409 と 429 だけです。ほかのエラーはボディが空です。

## ストリーミング

進捗と最終回答を受け取るには `Accept: text/event-stream` を送信します。ハンドラーは `Accept` の重みを尊重し、既定では JSON を使います。簡単なやり取りの例を示します。

```text
event: progress
data: "generate"

event: result
data: {"finishReason":"completed","text":"19:00"}
```

ストリーミング開始後のステータスは 200 のままです。`finishReason` を `result` イベントで読み、`thread_conflict` や `limit` を確認します。処理の振り分けで捕捉されなかったエラーがあると、`error` が `{"finishReason":"error"}` を伴って `result` の代わりに送出されます。

切断するとクライアントの応答待ちが終了します。Fetch と ASGI では、実行を依頼する前にキャンセルすると書き込みは行われません。実行開始後はサーバーが処理記録の保存まで続行します。プロセスの終了やストレージ障害で結果が不確かになることはあります。別の変更を提案する前に[結果が不確かな書き込みを復元](recovery.md)してください。

## 制限

ランタイムは質問を 16 KiB 以内、シリアライズ後のモデルリクエストをファイル添付前の時点で 64 KiB 以内に制限します。添付ファイルの制限はホストで適用します。[リクエストのコンテキスト](context.md#limits)を参照してください。

ホストはリクエストごとに `tokenBudget` または `token_budget` を設定できます。使用量が得られる場合、どちらの言語でも HTTP 応答に `totalTokens` を使います。生成とレビューのたびに消費量を計上します。予算を設定すると、使い切った場合やプロバイダーがトークン数を報告しない場合、負数、小数、安全な整数の範囲外の値を報告した場合に、モデルへの次のリクエストを停止します。1 回の応答で残りの予算を超えることはあります。
