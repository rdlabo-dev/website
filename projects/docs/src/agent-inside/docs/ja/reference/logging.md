---
title: "ログ記録"
sourceRevision: "593673f9e2c68c6d61b5a889af300b74e1aff2611dfc087e6a3f1eb3399f4d94"
---

既存のロガーを渡すと実行したツール、レビュアーの判断、各段階の所要時間を確認できます。SDK の診断ログは既定で無効です。

```ts
const agent = createAgent({ model, tools, logger: console })
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript では `debug`、`info`（NestJS では `log` も可）、`warn`、`error` のいずれかにオブジェクトを 1 つ渡します。Pino や Winston のインスタンスも使えます。Python では読みやすいメッセージを送り、構造化フィールドを `record.agent_inside` に格納します。ログレベルと出力先はアプリで設定します。たとえば単独で動く Python スクリプトでは `logging.basicConfig(level=logging.DEBUG)` を使います。stdio トランスポートを使う場合、ログは標準出力に書き込まないでください。

個々の呼び出しを確認するには debug を有効にします。完了または承認待ちのターンは info、`outcome_unknown` などその他の停止は warning、エラーは error で記録されます。両 SDK とも以下のフィールド名を使います。

| フィールド | 型 | SDK の記録内容とタイミング |
| --- | --- | --- |
| `message` | string | TypeScript のログ項目。Python では読みやすいメッセージを別に記録します。 |
| `event` | string | 常に記録。`generate`、`tool.review`、`answer.review`、`read`、`preview`、`execute`、`routing`、`compression`、`turn` のいずれか。 |
| `durationMs` | number | 各イベントの経過時間。 |
| `operation` | string | ターンの操作。`run`、`propose`、`approve`、`reject`、`restore` のいずれか。 |
| `tool` | string | ツール名を取得できる場合。 |
| `verdict` | string | レビューの判定を取得できる場合。 |
| `purpose` | string | 内部モデル呼び出しの目的。`classify` または `compress`。通常の生成では省略。 |
| `tier` | string | `routing` とレベル別の `generate` イベントにおける実際の振り分け先。`routine`、`reasoning`、`advanced` のいずれか。 |
| `classification` | string | ルーティングの結果。`selected`、`below_threshold`、`invalid` のいずれか。 |
| `confidence` | number | 分類器が報告した有効な信頼度の生の値。確率として補正されていません。 |
| `compressionOutcome` | string | 圧縮の結果。`accepted`、`invalid`、`unavailable`、`skipped_budget`、`skipped_request_size`、`skipped_oversized_pair` のいずれか。 |
| `tokens` | number | モデルの呼び出しで報告された使用量。 |
| `totalTokens` | number | 判明している場合はターンの使用量。モデル呼び出しが 1 回でも使用量を返さなかったり失敗したりすると、それ以前の使用量が分かっていても合計は不明になります。 |
| `finishReason` | string | `completed`、`pending`、`outcome_unknown`、または[停止理由](errors.md#when-a-turn-stops)。 |
| `actionStatus` | string | 保存された処理記録の状態。`completed`、`declined`、`not_executed` のいずれか。 |
| `limitReason` | string | 判明している場合の[具体的な制限](context.md#limits)。 |
| `failed` | Boolean | 呼び出しで例外が発生した場合。終了理由はない場合があります。 |

`execute` はコールバックの所要時間を記録します。業務上の結果は処理記録で確認します。ターン完了でもアクションが拒否されている場合があります。`routing` と `compression` はターンの中核処理での判断を記録します。分類・圧縮の所要時間と使用量は `generate` イベントの `purpose` で区別して確認します。

MCP の読み取りとアクションのターンでは同じオプションを `createMcpServer`、`create_mcp_server`、`register_tools` に渡します。直接呼び出しの診断は別に設定します。TypeScript では呼び出しオプションにロガーを渡し、Python では agent_inside.tools ロガーで DEBUG を有効にします。個人情報を含まない固定のツール名を使います。プロンプト、引数、出力、例外メッセージ、スレッドやアクションの ID は記録されません。アプリのログにもスレッド ID と提案 ID を残さないでください。

`agent.stream()` で圧縮（`compress`）、生成（`generate`）、ツール選択（`tool`）、レビュー（`review`）、照会（`read`）、プレビュー（`preview`）中の UI を更新します。SDK はロガーの障害を切り離し、ストリームの更新に影響させません。
