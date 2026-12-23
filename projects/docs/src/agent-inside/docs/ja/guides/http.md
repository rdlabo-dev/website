---
title: "HTTP 経由のチャット"
sourceRevision: 82b41ecaf226aa7b51235e87c88ae7a98c484900bbe1091498ab70a561702a74
---

認証済みの 1 つの POST ルートで、新しい質問、追加の質問、判断、失われた応答の復旧リクエストを扱います。複数のリクエストにまたがって会話を続けるには、[TypeScript](../typescript/approval.md#thread-storage) または [Python](../python/approval.md#thread-storage) でスレッドのストレージを設定します。

アプリは呼び出し元を認証し、CSRF 対策を行い、各スレッドへのアクセスを読み込み前に認可します。`context` はサーバー側で組み立てます。

## TypeScript

認証済みのルートから Fetch の応答を返します。たとえば Hono ではミドルウェアから渡されるコンテキストを使います。

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context'), storage: c.get('storage') }))
```

JSON 応答の場合、処理の振り分け前や振り分け中に Fetch リクエストが中止されると、シグナルの中止理由で Promise が拒否されることがあります。書き込みを再試行する前に保留中のアクションを復元してください。

Workers ではパッケージの `workerd` 条件により Wasm の静的インポートが選択されます。手動でバンドルする場合はこの条件を有効にし、インポートした `.wasm` をコンパイル済みモジュールとして含めます。

## Python

認証済みの ASGI HTTP ルート内で、リクエストと呼び出し元のコンテキストをエージェントに渡します。

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

JSON とストリーミングの応答については [ASGI の例](../../test/app_http.py)を参照してください。

## リクエスト

`Content-Type: application/json` を設定します。UTF-8 の JSON を 64 KiB 以内で送信します。以下のフィールドだけを使い、ID は変更せずに返してください。両 SDK とも JavaScript の `String.trim()` と同様に質問の前後の空白を取り除き、空の質問を拒否します。

| リクエスト | JSON ボディ |
| --- | --- |
| 質問 | `{ "question": "A table for four?" }` |
| 続行 | `{ "threadId": "...", "question": "How about six?" }` |
| 復元 | `{ "threadId": "...", "restore": true }` |
| 承認 | `{ "actionId": "...", "action": "approve" }` |
| 拒否 | `{ "actionId": "...", "action": "reject" }` |

表示中の提案の ID を `actionId` に指定します。利用者が明示的に選択した後で、`action` を `"approve"` または `"reject"` に設定します。クライアントからコンテキストや利用額の上限は指定できません。

## 応答

ストレージを使わずに読み取りが成功すると、`status` と、`output` に入った回答が返ります。

```json
{"status":"completed","output":"19:00"}
```

ストレージを使うと、読み取りでもスレッドの保存後に `handle` が `threadId` を返します。追加の質問にはその UUID を添えます。最初のターンが保存前に停止した場合、再試行時は ID を省略します。

アクションのあるエージェントで提案や処理記録を復元するには、同じ UUID を指定して `restore` を使います。読み取り専用のエージェントは復元リクエストを `thread_conflict` で拒否します。`threadId` が UUID でない場合、ストリーミングの開始前に HTTP 400 を返します。

### 承認待ち

`status` が `pending` なら、概要、変更内容、警告があればその内容、有効期限を表示します。判断を送るために、表示した `actionId` を保持します。次の [ASGI の例](../../test/app_http.py)では ID を短縮しています。

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Seats?",
  "changes": { "guests": 4 },
  "warnings": ["Non-refundable"],
  "expiresAt": 1797927492855
}
```

### 承認後

書き込みを確認できるのは `executed` の場合だけです。拒否時は `rejected`、書き込まれなかったことが確認できた場合は `not_executed` が返ります。有効なスレッドに現在のアクションがなければ、復元時に JSON の `null` が返ります。`outcome_unknown` の場合、再試行前に元の処理記録を確認します。JSON と SSE では承認待ちの提案と復元した処理記録に `actionId` が含まれます。失われた応答を復元するときは送信した ID と照合してください。

```json
{
  "status": "executed",
  "output": "Reserved 4",
  "threadId": "..."
}
```

## HTTP ステータスコード

HTTP 200 の場合は `status` で応答、提案、処理記録を区別します。リクエストの検証はストリーミングの開始前に行います。

| ステータス | 意味 | 対象 |
| --- | --- | --- |
| 400 | JSON やメッセージのフィールドが不正（空の質問を含む） | JSON と SSE |
| 405 | POST 以外のメソッド | JSON と SSE |
| 406 | `Accept` が JSON と SSE のどちらも許可していない | JSON と SSE |
| 409 | `thread_conflict` | JSON |
| 413 | 本文が 64 KiB を超えている | JSON と SSE |
| 415 | 未対応の `Content-Type` | JSON と SSE |
| 422 | `limit` または `max_steps` | JSON |
| 500 | ターンまたは実行依頼の失敗 | JSON |

422 の場合は、再試行前にリクエストまたは予算を調整します。ターンの処理上限に達しているため、レート制限の解除を待っても解決しません。リクエスト本文が 64 KiB を超える場合は、従来どおりターン開始前に 413 を返します。

[ターンが停止](recovery.md#stopped-turns)すると JSON オブジェクトが返ります。たとえば `{"error":"thread_conflict"}`、`{"error":"limit","limitReason":"token_budget"}`、`{"error":"max_steps"}`、`{"error":"error"}` です。`limit` の場合、`limitReason` は `request_size` または `token_budget` で、省略されることもあります。500 の応答には内部の詳細を含めません。400 や 413 などリクエストのエラーでは本文は空です。

## ストリーミング

進捗と最終回答を受け取るには `Accept: text/event-stream` を送信します。ハンドラーは `Accept` の重みを尊重し、既定では JSON を使います。簡単なやり取りの例を示します。

```text
event: progress
data: "generate"

event: result
data: {"status":"completed","output":"19:00"}
```

ストリーミングが始まると、HTTP ステータスは 200 のままです。終了イベントは 2 種類とも処理してください。成功時の `result` には上記と同じ JSON が含まれます。`error` イベントには JSON 応答と同じエラーオブジェクトが含まれ、制限の理由がわかる場合はそれも含まれます。

切断するとクライアントの応答待ちが終了します。Fetch と ASGI では、実行を依頼する前にキャンセルすると書き込みは行われません。実行開始後はサーバーが処理記録の保存まで続行します。プロセスの終了やストレージ障害で結果が不確かになることはあります。別の変更を提案する前に[結果が不確かな書き込みを復元](recovery.md)してください。

## 制限

ランタイムは質問を 16 KiB、添付ファイルを追加する前のシリアライズ済みモデルリクエストを 64 KiB に制限します。添付ファイルの制限はホストで適用してください。制限の詳細とトークン数は[ターンのログ](context.md#limits)で確認します。

ホストではリクエストごとに `tokenBudget` または `token_budget` を設定できます。生成とレビューのたびに使用量を計上します。予算を使い切った場合や、プロバイダーが報告するトークン数が欠落しているか、負数、小数、安全な整数の範囲外の場合は、予算を設定していると次のモデルリクエストを停止します。1 回の応答で残りの予算を超えることがあります。
