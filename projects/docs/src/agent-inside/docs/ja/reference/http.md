---
title: "HTTP プロトコル"
sourceRevision: "407488e2ee750555dc60153985d789765970e6a07628767997d6bfe452d293fe"
---

[ルートを設定する](../examples/http.md)

## リクエスト

`Content-Type: application/json` を設定します。UTF-8 の JSON を 64 KiB 以内で送信します。以下のフィールドだけを使い、ID は変更せずに返してください。両 SDK とも JavaScript の `String.trim()` と同様に質問の前後の空白を取り除き、空の質問を拒否します。

| リクエスト | JSON ボディ |
| --- | --- |
| 確認すること | `{ "question": "Do you have a table for four?" }` |
| 呼び出し元が生成した UUID での初回の質問 | `{ "question": "Do you have a table for four?", "newThreadId": "00000000-0000-4000-8000-000000000001" }` |
| 追加の質問 | `{ "threadId": "...", "question": "What about six?" }` |
| 復元 | `{ "threadId": "...", "restore": true }` |
| 承認 | `{ "actionId": "...", "action": "approve" }` |
| 拒否 | `{ "actionId": "...", "action": "reject" }` |

表示中の提案の ID を `actionId` に指定します。明示的な選択を受けて `action` に `"approve"` または `"reject"` を設定します。クライアントからコンテキストや利用額の上限は指定できません。

JSON または SSE で初回応答を復元するには、新しい UUID を永続化し、`newThreadId` として質問と一緒に送信します。範囲を限定したストレージが必要です。このフィールドは質問にだけ使えます。`threadId` との併用や無効な UUID の送信はストリーミング開始前に HTTP 400 を返します。

応答が届かなければその UUID で `{ "threadId": "...", "restore": true }` を送信し、保存した質問と処理記録を確認します。保存済みの ID で再作成すると HTTP 409 または SSE の `thread_conflict` エラーが返ります。初回リクエストの処理中は検索が競合する場合があります。再試行前に書き込みの有無を確認します。

## 応答

ストレージを使わずに読み取りが成功すると、`status` と、`output` に入った回答が返ります。

```json
{"status":"completed","output":"19:00"}
```

ストレージを使う場合、読み取りだけでもスレッドが保存されると `handle` は `threadId` を返します。続く質問にはその UUID を添えます。

`restore: true` と同じ UUID を送ると、読み取り専用エージェントでも保存した会話を開き直せます。ストレージを選ぶ前に会話へのアクセスを認可します。JSON と SSE のどちらでも、保持したユーザーメッセージとアシスタントの応答を返します。UUID 以外の `threadId` はストリーミング開始前に HTTP 400 を返します。

```json
{
  "threadId": "00000000-0000-4000-8000-000000000001",
  "status": "completed",
  "output": "19:00",
  "history": [
    { "role": "user", "content": "What times are available?" },
    { "role": "assistant", "content": "19:00" }
  ]
}
```

`history` は復元時だけ含まれます。表示前に[保持される内容](context.md#conversation-history)を確認します。復元結果は最後のアシスタントメッセージとして表示済みの場合があります。

### 承認待ち

`status` が `pending` なら、概要、変更内容、警告があればその内容、有効期限を表示します。判断を送るために、表示した `actionId` を保持します。次の [ASGI の例](../../test/app_http.py)では ID を短縮しています。

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Change the number of guests?",
  "changes": { "guests": 4 },
  "warnings": ["Nonrefundable"],
  "expiresAt": 1797927492855
}
```

### 承認後

書き込みを確認できるのは `executed` の場合だけです。ユーザーが提案を拒否した場合は `rejected`、SDK が変更なしを確認した場合は `not_executed` です。

現在の結果がない場合、復元時に `status: null` と保持されている履歴が返ります。`outcome_unknown` の場合はホスト側 SDK の復元メソッドでアクション ID を取得し、元の処理記録を確認してから再試行します。このステータスでは HTTP と SSE は ID を省略します。JSON と SSE では承認待ちの提案と復元した処理記録に `actionId` が含まれます。応答が届かず復元したときは、送信した ID と照合します。

```json
{
  "status": "executed",
  "output": "Booked for four guests",
  "threadId": "..."
}
```

## HTTP ステータスコード

HTTP 200 では `status` で回答、提案、処理記録を区別します。リクエストの検証はストリーミング開始前に行います。

| ステータス | 意味 | 応答形式 |
| --- | --- | --- |
| 400 | JSON またはメッセージのフィールドが不正（空の質問を含む） | JSON と SSE |
| 405 | POST 以外のメソッド | JSON と SSE |
| 406 | `Accept` が JSON と SSE のどちらも許可していない | JSON と SSE |
| 409 | `thread_conflict` | JSON |
| 413 | 本文が 64 KiB を超えている | JSON と SSE |
| 415 | 未対応の `Content-Type` | JSON と SSE |
| 422 | `limit` または `max_steps` | JSON |
| 500 | ターンの開始または実行に失敗 | JSON |

422 はターンの処理上限に達したことを示します。再試行前にリクエストや予算を調整します。レート制限の解除を待っても解決しません。本文が 64 KiB を超えるとターン開始前に 413 を返します。

[ターンが停止](errors.md#when-a-turn-stops)すると JSON オブジェクトが返ります。たとえば `{"error":"thread_conflict"}`、`{"error":"limit","limitReason":"token_budget"}`、`{"error":"max_steps"}`、`{"error":"error"}` です。`limit` の場合、`limitReason` は `request_size` または `token_budget` で、省略されることもあります。500 の応答には内部の詳細を含めません。400 や 413 などリクエストのエラーでは本文は空です。

## ストリーミング

進捗、生成中のテキスト断片、最終回答を受け取るには `Accept: text/event-stream` を送ります。ハンドラーは `Accept` の重みを尊重し、既定では JSON を使います。簡単なやり取りの例を示します。

```text
event: progress
data: "generate"

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

進捗の段階は `compress`（SDK が[以前のターンを要約](context.md#long-conversations)するとき）、`generate`、`tool`（モデルがツールを選択または呼び出しを組み立てるとき）、`review`、`read`、`preview` です。`tool`、`read`、`preview` では許可されたツールに説明があれば、`event: progress` は文字列だけでなく `{"stage":"tool","description":"..."}` を送信します。

`text` の断片を逐次送るのは回答レビューが不要な場合だけです。構造化された `output` スキーマを使わず、読み取り専用かツールなしのターンが該当します。HTTP は添付フィールドを拒否します。SDK のストリーミング API を直接使うと、プロバイダーが完了時に初めて未対応ファイルを拒否する場合があるため添付付き回答はバッファーに保持されます。モデルがツール呼び出し前に前置きを出力した場合や途中で停止した場合、ハンドラーは `event: reset`（`data: null`）を送り、クライアントが `progress: "tool"` または終了イベントの前に下書きを消せるようにします。許可されたアクションがあるターンでは `answer.review` を通るまで回答を保持し、検証済みの応答を `event: result` で届けます。

ストリーミング開始後の HTTP ステータスは 200 のままです。両方の終了イベントに対応してください。成功時の `result` は上記と同じ JSON を含み、先に届いた `text` の断片より常に優先します。`error` イベントには JSON 応答と同じエラーオブジェクトが含まれ、制限の理由がわかればそれも含まれます。

切断するとクライアントの応答待ちが終わります。Fetch と ASGI では、実行前にキャンセルすると書き込みを防げる場合があります。実行開始後は処理記録の保存までサーバーで処理が続きます。プロセスの異常終了やストレージ障害で結果が不明になる場合があります。次の変更を提案する前に[元の書き込みの結果を確認](errors.md#when-the-outcome-is-unknown)してください。

## 制限

質問は 16 KiB、シリアライズしたモデルリクエストは添付前に 64 KiB までです。添付の制限はホストが設定します。詳細とトークン数は[ターンのログ](context.md#limits)を確認します。

各質問にはホストがエージェント作成時に設定したステップ上限（[TypeScript](../typescript/agent.md#limit-steps-per-question)、[Python](../python/agent.md#limit-steps-per-question)）が適用されます。既定は 5 です。リクエスト本文に `limits` または `maxSteps` を含めると HTTP 400 が返ります。

ホストではリクエストごとに `tokenBudget` または `token_budget` を設定できます。生成とレビューのたびに使用量を計上します。予算を使い切った場合や、プロバイダーが報告するトークン数が欠落しているか、負数、小数、安全な整数の範囲外の場合は、予算を設定していると次のモデルリクエストを停止します。1 回の応答で残りの予算を超えることがあります。
