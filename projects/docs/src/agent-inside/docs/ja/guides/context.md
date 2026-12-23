---
title: "コンテキストと履歴"
sourceRevision: b5c3aa34f2149ff93bc6f7a5daf2bb801e7f3c4ab91603893847ff5e790ebd25
---

利用者が West 店の画面を見ながら「何席ありますか？」と質問します。モデルには店舗名が必要です。ツールには認証済みの利用者の権限が必要です。

| フィールド | 渡す内容 | モデルとレビュアーに見えるか |
| --- | --- | --- |
| `context` | 現在の呼び出し元のサービスと権限 | ツールが返さない限り見えません |
| `ephemeral` | 選択中の店舗など、このターンの公開情報 | はい |
| `instructions` | 「日本円で見積もる」などの信頼できるルール | はい |
| `prior` | 過去の質問と回答のペア（`agent.run` 用） | はい |

呼び出し元が利用を許可されたサービスを `context` として使います。[TypeScript](../typescript/mcp.md#share-permissions-across-callers) と [Python](../python/mcp.md#share-permissions-across-callers) の例では、直接呼び出し、チャット、MCP で同じ権限チェックを使います。

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

Python のチャット例では、`main()` の `async with` ブロック内で `agent` を作成した後にこの呼び出しを置きます。

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## 会話履歴

アプリで管理する履歴には `prior` を使います。例は `[["Dinner?", "How many guests?"]]` です。スレッドと [HTTP](http.md) はそれぞれ独自の履歴を管理します。`context`、`instructions`、`ephemeral` はサーバー側で `handle` を呼び出すときに設定します。

これらのフィールドは会話履歴として保存されません。ただし、モデルが参照した情報が回答や呼び出し案に含まれることがあります。

後続のターンに引き継がれるのは質問と最終回答だけです。ツールの結果とカーソルは自動では引き継がれません。ランタイムは履歴を要約せず、32 組かつシリアライズ後に 16 KiB 以内に収まるよう古いペアから削除します。例外は直近のアクションの処理記録です。対応する質問を削除しても履歴が 16 KiB を超える場合がありますが、処理記録は保持できます。承認待ちの提案は別に保存します。同じツールを使える場合でも、ストレージの範囲は利用者とリソースで限定します。重要な事実はサービスで再確認してください。読み取り後の生成テキストが、誤って成功を報告することがあります。

## ページ分割

件数や合計はアプリで計算します。一覧を閲覧する場合は、公開結果スキーマを通じて `{ items, nextCursor }` を返す通常の読み取りツールを公開します。カーソルと各ページへのアクセス権はアプリで検証します。[TypeScript](../../test/agent.mjs) と [Python](../../test/agent.py) の例を参照してください。

1 ターンで生成できるのは 5 回です。4 ページ読み取ると、修正が不要だった場合でも回答の生成は残り 1 回です。最後の生成では許可された変更だけを提示します。それでもモデルが読み取りを求めた場合、レビューや実行の前に `max_steps` で停止します。変更案は引き続きレビューとプレビューを経て人に承認を求められます。過去の会話を追加する前のシリアライズ済みランタイムコマンドを 16 KiB に収める必要があるため、根拠が蓄積するとそれより早く `limit` に達することがあります。

## 制限

画面データと過去の会話は合わせて 16 KiB 以内に収めます。指示を含むガイダンスはシリアライズ後に 64 KiB が上限です。ツール定義を含むモデルリクエスト全体も、ファイル添付前の時点で 64 KiB 以内に収める必要があります。

[`AgentError`](recovery.md#stopped-turns) の理由が `limit` なら、TypeScript では `limitReason`、Python では `limit_reason` を確認します。両 SDK とも、取得できた場合には `limitReason` と `totalTokens` をログにも記録します。

| 理由 | 確認事項 |
| --- | --- |
| `request_size` | 質問は 16 KiB 以内に収めます。シリアライズしたガイダンスと各モデルリクエストには、それぞれ 64 KiB の上限があります。指示、履歴、ツール定義を短くし、大きな結果はページに分けます。最初のリクエストが収まってもレビューや次の生成で上限を超えることがあります。 |
| `token_budget` | 設定した予算と生成・レビュー全体の使用量を確認します。予算を設定した推論は、トークン数の欠落や不正な値でも停止します。 |
| 記載なし | 上記の根拠やコンテキストの個別の上限など、その他の制限では理由なしで `limit` が記録されます。 |

## 呼び出しの監視

既存のロガーを渡すと、実行したツール、レビュアーの判断、各ステップの所要時間を確認できます。省略すると SDK の診断を無効にできます。

```ts
const agent = createAgent({ model, tools, logger: console });
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript では `debug`、`info`（NestJS では `log` も可）、`warn`、`error` のいずれかにオブジェクトを 1 つ渡します。Pino や Winston のインスタンスも使えます。Python では読みやすいメッセージを送り、構造化フィールドを `record.agent_inside` に格納します。ログレベルと出力先はアプリで設定します。たとえば単独で動く Python スクリプトでは `logging.basicConfig(level=logging.DEBUG)` を使います。stdio トランスポートを使う場合、ログは標準出力に書き込まないでください。

個々の呼び出しを確認するには debug を有効にします。完了または承認待ちのターンは info、`outcome_unknown` などその他の停止は warning、エラーは error で記録されます。両 SDK とも以下のフィールド名を使います。

| フィールド | 型 | 記録される条件 |
| --- | --- | --- |
| `message` | string | TypeScript のログ項目。Python では読みやすいメッセージを別に記録します。 |
| `event` | string | 常に記録。`generate`、`tool.review`、`answer.review`、`read`、`preview`、`execute`、`turn` のいずれか。 |
| `durationMs` | number | 各イベントの経過時間。 |
| `operation` | string | ターンの操作。`run`、`propose`、`approve`、`reject`、`restore` のいずれか。 |
| `tool` | string | ツール名を取得できる場合。 |
| `verdict` | string | レビューの判定を取得できる場合。 |
| `tokens` | number | モデルの呼び出しで報告された使用量。 |
| `totalTokens` | number | 判明している場合のターン全体の使用量。 |
| `finishReason` | string | `completed`、`pending`、`outcome_unknown`、または[停止理由](recovery.md#stopped-turns)。 |
| `actionStatus` | string | 保存された処理記録の状態。`completed`、`declined`、`not_executed` のいずれか。 |
| `limitReason` | string | 判明している場合の[具体的な制限](#limits)。 |
| `failed` | Boolean | 呼び出しで例外が発生した場合。終了理由はない場合があります。 |

`execute` イベントはコールバックの所要時間を記録します。業務上の結果は処理記録で確認します。ターンが完了してもアクションが拒否されている場合があります。

MCP の読み取りとアクションのターンでは、同じオプションを `createMcpServer`、`create_mcp_server`、`register_tools` に渡します。直接呼び出しの診断は別に設定します。TypeScript では呼び出しオプションにロガーを渡し、Python では agent_inside.tools という名前のロガーで DEBUG を有効にします。ツール名には個人情報を含まない固定の名前を使います。プロンプト、引数、出力、例外メッセージ、スレッドやアクションの識別子は記録されません。

生成、レビュー、読み取り中の UI 更新には `onProgress` または `on_progress` を使います。進捗コールバックで例外が発生すると操作が中断します。SDK はロガーの障害を切り離すため、進捗ストリームには影響しません。
