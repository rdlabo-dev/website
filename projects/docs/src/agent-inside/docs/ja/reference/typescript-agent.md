---
title: "TypeScript エージェント API"
sourceRevision: "560ff3730042ad4ef9527d4092cc07879f3ddebefea29b16bcec2aa4b0762600"
---

## createAgent()

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `model` | [言語モデル](typescript-models.md#what-model-accepts)または [3 つのモデル](../typescript/agent.md#route-questions-by-difficulty) | はい | — | 応答を生成するか、ツールの呼び出しを提案します。 |
| `tools` | ツール名をキーとするマップ | いいえ | 空 | このエージェントに必要な操作だけを登録します。 |
| `reviewer` | [言語モデル、判定モデルまたは `DecisionProvider`](../typescript/agent.md#choose-a-reviewer) | いいえ | `model.reviewer` または `model` | ルーティング時は `routine` が既定のレビュアーを提供します。呼び出し案を確認し、アクションが使える場合は変更完了を誤って伝えていないか回答も確認します。 |
| `version` | string | アクションがある場合 | なし | 保存した契約を識別します。 |
| `logger` | [ロガー](logging.md) | いいえ | なし | 診断イベントを記録します。 |

## async agent.run()

第 1 引数に質問、第 2 引数に以下のプロパティを必要に応じて含めたオブジェクトを渡します。モデルに何が見えるかは[コンテキストと履歴](context.md)を参照してください。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `context` | アプリが定義 | ツールが必要とする場合 | なし | アプリが確定した値、現在の権限、サービスをツールに渡します。 |
| `storage` | [スレッドのストレージ](../typescript/storage.md) | アクションまたは保存するスレッド | なし | 現在の呼び出し元に紐付けてターンを保存します。 |
| `threadId` | UUID 文字列 | 追加の質問 | ストレージがあれば新規スレッド | [保存済みの会話を続けます](../typescript/agent.md#run-the-agent)。 |
| `instructions` | string | いいえ | なし | このターンで使う、信頼できるアプリからの指示。 |
| `ephemeral` | JSON オブジェクト | いいえ | なし | この質問で[考慮する事実](../typescript/agent.md#give-the-model-information-from-your-app)をモデルに渡します。 |
| `files` | [添付ファイル](../typescript/agent.md#attach-images-and-pdfs) | いいえ | 空 | ファイルを順番に送ります。 |
| `output` | オブジェクトスキーマ | いいえ | テキスト | [型付きの応答](../typescript/agent.md#get-a-typed-response)を求めます。 |
| `tokenBudget` | 整数 | いいえ | 予算の指定なし | 分類、生成、レビューのトークン数を制限します。 |
| `preview` | Boolean | いいえ | `true` | 人による承認を求めます。変更できるのはホストだけです。 |
| `approvalTimeoutMs` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値です。 |
| `signal` | AbortSignal | いいえ | なし | キャンセルを要求します。 |

### 提案を承認または拒否する

質問を省略し、以下のフィールドと同じ範囲の `storage`、最新の `context`、必要に応じて `signal` だけを渡します。エージェントが[判断を受け取る](../typescript/approval.md#request-approval-in-chat)にはアクションの登録が必要です。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `actionId` | string | はい | — | 表示中の提案の ID を使います。 |
| `action` | string | はい | — | 選択後に `approve` または `reject` を送ります。 |

## agent.stream()

`agent.run()` と同じ質問とオプションを使います。承認の判断は `agent.run()` で送ります。`agent.stream()` を呼び出すとすぐにターンが始まり、3 つのメンバーを持つ `StreamResult` が返ります。

- `stream` を反復処理して[進捗、テキスト、リセットのイベント](../typescript/agent.md#track-the-agent-loop)を受け取ります。テキストは暫定版です。回答レビュー、構造化出力、添付ファイルが必要な呼び出しでは最終結果までテキストは届きません。
- ストリームがテキストを出力しなくても `result` を await して結果を取得します。終了通知前にプロバイダーが切断するとターンは失敗します。
- 途中で受信をやめる場合は `close()` を await してキャンセルし、後処理を待ちます。開始済みの書き込みは取り消せません。

## 結果

`status` を `agent.run()` の結果で確認し、次の動作を決めます。例外が発生したら[停止理由](errors.md#when-a-turn-stops)を確認します。

| ステータス | 対応 |
| --- | --- |
| `completed` | 応答や型付きの回答を `result.output` から読み取ります。 |
| `pending` | [提案を表示して判断を求めます](../typescript/approval.md#request-approval-in-chat)。 |
| `executed` | `output` の公開用の確認メッセージを表示し、レコードを再読み込みします。 |
| `rejected` | 利用者が拒否しました。レコードは変更しません。 |
| `not_executed` | 書き込まれなかったことをサービスが確認しました。変更を提案する前に再読み込みします。 |
| `outcome_unknown` | 再試行する前に[元の処理記録を確認](errors.md#when-the-outcome-is-unknown)します。 |

| プロパティ | 型 | 取得できる条件 |
| --- | --- | --- |
| `status` | string | 常に取得できます。上記の 6 つのステータスを参照してください。 |
| `threadId` | string | 保存用のスレッド ID が返された場合。 |
| `output` | テキストまたは型付きの回答 | `completed` では回答、`executed`、`rejected`、`not_executed` では処理記録のテキストが返ります。 |
| `actionId` | string | 承認待ちの提案または処理記録。 |
| `toolId` | string | 承認待ちの提案のみ。ツール定義を識別します。 |
| `summary` | string | 承認待ちの提案のみ。 |
| `changes` | オブジェクト | 承認待ちの提案のみ。 |
| `warnings` | 文字列のリスト | 承認待ちの提案に任意で含まれます。 |
| `expiresAt` | 整数 | 承認待ちの提案のみ。ミリ秒単位の Unix 時刻。 |

## ターンが停止した場合の処理

`@agent-inside/core` の `AgentError` を捕捉し、`reason` と `limitReason` を確認します。アプリの例外は別に伝わります。書き込みを再試行する前に[復旧手順を選びます](errors.md#when-a-turn-stops)。

## async agent.restore()

`await agent.restore(threadId, { context, storage })` は[保存した会話と最新の結果](../typescript/agent.md#retrieve-a-conversation)を返します。ツールが必要とする場合は `context` を渡します。

## async agent.handle()

質問、判断、復元リクエストは 1 つの[認証済み HTTP エンドポイント](../examples/http.md)で処理します。

`return agent.handle(request, { context, storage })` は Fetch の `request` を受け取り、`Promise<Response>` を返します。

ホストのオプションは `context`、`storage`、`instructions`、`ephemeral`、`tokenBudget`、`preview`、`approvalTimeoutMs` で、[既定値は質問時と同じ](#async-agentrun)です。

[TypeScript リファレンス](@agent-inside.core.md#createagent)
