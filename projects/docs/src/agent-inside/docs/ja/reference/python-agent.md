---
title: "Python エージェント API"
sourceRevision: "3e417f4ab01815b2eb68b1ecb8a117b40b23721db1d669d84b0e5bee3aeee441"
---

## Agent()

| パラメーター | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `model` | [`generate` を持つオブジェクト](python-models.md#what-model-accepts)または [3 つのモデル](../python/agent.md#route-questions-by-difficulty) | はい | — | 応答を生成するか、ツールの呼び出しを提案します。 |
| `router` | [`generate` を持つオブジェクト](python-models.md#how-the-sdk-selects-a-model) | いいえ | 3 段階構成では `routine` | 各質問を処理する階層を選びます。単一モデルでは省略します。 |
| `tools` | デコレーターを適用した関数のシーケンス | いいえ | 空 | このエージェントに必要な操作だけを登録します。 |
| `limits["max_steps"]` | 1〜255 の整数 | いいえ | 5 | 修正を含む[質問ごとのステップ数](../python/agent.md#limit-steps-per-question)。最後のステップで照会が完了した場合や照会が重複した場合、モデルはツールなしでもう一度回答できます。 |
| `version` | string | アクションがある場合 | なし | 保存した契約を識別します。 |
| `logger` | [ロガー](logging.md) | いいえ | なし | 診断イベントを記録します。 |

## async agent.run()

質問に続けてキーワード引数を渡します。モデルに何が見えるかは[コンテキストと履歴](context.md)を参照してください。

| パラメーター | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `question` | string | 質問のターン | — | ユーザーのメッセージ。 |
| `context` | アプリが定義 | ツールが必要とする場合 | なし | アプリが確定した値、現在の権限、サービスをツールに渡します。 |
| `storage` | [スレッドのストレージ](../python/storage.md) | アクションまたは保存するスレッド | なし | 現在の呼び出し元に紐付けてターンを保存します。 |
| `new_thread_id` | UUID 文字列 | いいえ | ストレージ使用時に生成 | [初回応答を復元](../python/storage.md#recover-a-missing-first-reply)します。ストレージが必要です。`thread_id` は省略します。 |
| `thread_id` | UUID 文字列 | 追加の質問 | ストレージがあれば新規スレッド | [保存済みの会話を続けます](../python/agent.md#run-the-agent)。 |
| `instructions` | string | いいえ | なし | このターンで使う、信頼できるアプリからの指示。 |
| `ephemeral` | JSON オブジェクト | いいえ | なし | このターンでモデルに見せる情報。 |
| `files` | [添付ファイル](../python/agent.md#attach-images-and-pdfs) | いいえ | 空 | ファイルを順番に送ります。 |
| `output` | Python の型 | いいえ | テキスト | [型付きの応答](../python/agent.md#get-a-typed-response)を求めます。 |
| `token_budget` | 整数 | いいえ | 独自の予算なし | 分類や生成のリクエストごとに、事前に残りのトークン数を確認します。 |
| `preview` | Boolean | いいえ | `True` | 人による承認を求めます。変更できるのはホストだけです。 |
| `approval_timeout_ms` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値です。 |

### 提案を承認または拒否する

質問は省略します。以下のフィールドと同じ範囲の `storage`、最新の `context` だけを渡します。エージェントが[判断を受け取る](../python/approval.md#request-approval-in-chat)にはアクションの登録が必要です。

| パラメーター | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `action_id` | string | はい | — | 表示中の提案の ID を使います。 |
| `action` | string | はい | — | 選択後に `approve` または `reject` を送ります。 |

## agent.stream()

`agent.run()` と同じ質問とオプションを使います。承認の判断は `agent.run()` で送ります。`agent.stream()` を呼び出すとすぐにターンが始まり、3 つのメンバーを持つ `StreamResult` が返ります。

- `stream` を反復処理し、[進捗、テキスト、リセットのイベント](../python/agent.md#track-the-agent-loop)を受け取ります。テキストは暫定的なものです。アクションが許可されたターンや、構造化出力または添付ファイルを使うターンでは、最終結果までテキストを返しません。
- ストリームがテキストを出力しなくても `result` を await して結果を取得します。終了通知前にプロバイダーが切断するとターンは失敗します。
- 途中で受信をやめる場合は `close()` を await してキャンセルし、後処理を待ちます。開始済みの書き込みは取り消せません。

## 結果

`result.status` でアプリの次の処理を決めます。

| ステータス | 対応 |
| --- | --- |
| `completed` | 応答や型付きの回答を `result.output` から読み取ります。 |
| `pending` | [提案を表示して判断を求めます](../python/approval.md#approve-or-reject)。 |
| `executed` | `output` の公開用の確認メッセージを表示し、レコードを再読み込みします。 |
| `rejected` | 利用者が拒否しました。レコードは変更しません。 |
| `not_executed` | 書き込まれなかったことをサービスが確認しました。変更を提案する前に再読み込みします。 |
| `outcome_unknown` | 再試行する前に[元の処理記録を確認](errors.md#when-the-outcome-is-unknown)します。 |

| 属性 | 型 | 取得できる条件 |
| --- | --- | --- |
| `status` | string | 常に取得できます。上記の 6 つのステータスを参照してください。 |
| `usage` | Usage | 今回の呼び出しに限った[モデルへのリクエスト数と報告されたトークン数](../python/agent.md#log-calls-and-token-usage)。 |
| `thread_id` | string | 保存用のスレッド ID が返された場合。 |
| `output` | テキストまたは型付きの回答 | `completed` では回答、`executed`、`rejected`、`not_executed` では処理記録のテキストが返ります。 |
| `action_id` | string | 承認待ちの提案、処理記録、または `outcome_unknown`。 |
| `tool_id` | string | 承認待ちの提案のみ。ツール定義を識別します。 |
| `summary` | string | 承認待ちの提案のみ。 |
| `changes` | オブジェクト | 承認待ちの提案のみ。 |
| `warnings` | 文字列のリスト | 承認待ちの提案に任意で含まれます。 |
| `expires_at` | 整数 | 承認待ちの提案のみ。ミリ秒単位の Unix 時刻。 |

## ターンが停止した場合の処理

`agent_inside` の `AgentError` を捕捉し、`reason` と `limit_reason` を確認します。アプリの例外は別に伝わります。書き込みを再試行する前に[復旧手順を選びます](errors.md#when-a-turn-stops)。

## async agent.restore()

`await agent.restore(thread_id, context=context, storage=storage)` は[保存した会話と最新の結果](../python/agent.md#retrieve-a-conversation)を返します。ツールが必要とする場合は `context` を渡します。

`run` または `stream` の構造化された回答を復元するには、そのオブジェクトのスキーマを `output` に渡します。保存済み JSON の値を変えずに受け入れるスキーマが必要です。プレーンテキストの回答、構造化出力の記録がない古い回答、互換性のないデータでは `thread_conflict` が発生します。保存済みの回答をテキストで読む場合は `output` を省略します。このオプションは `completed` の回答にのみ適用されます。

## async agent.handle()

質問、判断、復元リクエストは 1 つの[認証済み HTTP エンドポイント](../examples/http.md)で処理します。

`await agent.handle(scope, receive, send, context=context, storage=storage)` は応答を送信し、`None` を返します。

| ASGI の必須引数 | 型 | 用途 |
| --- | --- | --- |
| `scope` | 辞書 | HTTP リクエストのメタデータ。 |
| `receive` | 非同期の呼び出し可能オブジェクト | リクエストイベントを読み取ります。 |
| `send` | 非同期の呼び出し可能オブジェクト | 応答イベントを送ります。 |

ホストのオプションは `context`、`storage`、`instructions`、`ephemeral`、`token_budget`、`preview`、`approval_timeout_ms` で、[既定値は質問時と同じ](#async-agentrun)です。

[Python リファレンス](python.md#agent)
