---
title: "HTTP プロトコル"
sourceRevision: "cba71ba7460b010d91b781c5f8555e1db89c46655ad440b1a08147988ae3f6f8"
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

`history` を含むのは復元時だけです。表示前に[保持される内容](context.md#conversation-history)を確認します。復元した出力がすでにアシスタントの最後のメッセージに含まれる場合があります。直近の質問と回答が履歴の上限を超えると `history` は空になりますが、`output` には完了済みの回答が残ります。HTTP は構造化された回答を JSON テキストで返します。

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
data: {"stage":"generate"}

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

各 `progress` イベントは JSON オブジェクトを含みます。`stage` で現在の処理を確認します。ステージは `compress`（SDK が[過去のターンを要約する](context.md#long-conversations)とき）、`generate`、`tool`（モデルがツールを選択するか呼び出しを組み立てるとき）、`read`、`preview` です。`tool`、`read`、`preview` では、`{"stage":"tool","description":"List open tables"}` のように、利用を許可されたツールの説明も含まれることがあります。

`text` がリアルタイムに届くのは、構造化された `output` スキーマを指定せず、読み取り専用またはツールなしで実行するターンだけです。HTTP リクエストでは添付ファイルのフィールドは拒否されます。SDK のストリーミング API を直接使う場合、未対応のファイルをプロバイダーが処理終了時に初めて拒否することがあるため、添付ファイルを含む質問への回答はバッファーに保持します。モデルがツール呼び出しの前に前置きを出力した場合や途中で停止した場合、ハンドラーは `event: reset`（`data: null`）を送ります。クライアントは `tool` ステージや終了イベントの前に下書きを消去します。アクションが許可されたターンでは回答をバッファーに保持し、`event: result` で返します。

ストリーミング開始後の HTTP ステータスは 200 のままです。両方の終了イベントに対応してください。成功時の `result` は上記と同じ JSON を含み、先に届いた `text` の断片より常に優先します。`error` イベントには JSON 応答と同じエラーオブジェクトが含まれ、制限の理由がわかればそれも含まれます。

切断するとクライアントの応答待ちが終わります。Fetch と ASGI では、実行前にキャンセルすると書き込みを防げる場合があります。実行開始後は処理記録の保存までサーバーで処理が続きます。プロセスの異常終了やストレージ障害で結果が不明になる場合があります。次の変更を提案する前に[元の書き込みの結果を確認](errors.md#when-the-outcome-is-unknown)してください。

## 制限

質問は 16 KiB、シリアライズしたモデルリクエストは添付前に 64 KiB までです。添付の制限はホストが設定します。詳細とトークン数は[ターンのログ](context.md#limits)を確認します。

各質問にはホストがエージェント作成時に設定したステップ上限（[TypeScript](../typescript/agent.md#limit-steps-per-question)、[Python](../python/agent.md#limit-steps-per-question)）が適用されます。既定は 5 です。リクエスト本文に `limits` または `maxSteps` を含めると HTTP 400 が返ります。

ホストはリクエストごとに `tokenBudget` または `token_budget` を設定できます。モデルへの全リクエストが対象です。予算を設定しているときは、予算を使い切った場合や、報告された使用量から SDK が有効な合計トークン数を算出できない場合に、次のモデル呼び出しを停止します。1 回の応答で残りの予算を超える場合はあります。
