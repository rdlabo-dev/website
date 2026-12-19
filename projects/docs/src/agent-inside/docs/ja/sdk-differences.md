---
title: SDK の違い
sourceRevision: 772a078a2d0a4af11c9c4325bc7d19c971176b6945f082268c5bd7e5c26572a6
---

[TypeScript API](typescript/reference.md) で共通のエージェントとスレッドの操作を定義します。[Python API](python/reference.md) では `createAgent(...)` に相当する `Agent(...)` を使い、`run_streamed` などのメソッド名にスネークケースを使います。API 生成時に両者のメソッド群、`tool`、`ToolKind` を検査します。

どちらの SDK でも空席を検索し、書き込み前に承認を求められます。アプリとストレージに合う方を選んでください。

| 操作 | TypeScript | Python |
| --- | --- | --- |
| 検索を共有 | Core の読み取りを再利用 | `mcp` の追加依存関係で型付き読み取りを再利用 |
| 関連する読み取りをレビュー | 提供された読み取りから Core が[フィールドの要約](typescript/tools.md#reviewing-related-reads)を生成可能 | 組み込みの Chat Completions レビュー機能が[型付き関数](python/tools.md#validate-a-read-result)から同じ要約を取得 |
| 相対日付を解決 | [実行時の指示](typescript/tools.md#dates-in-portable-tools)で店舗の営業日を渡す | [実行時の指示](python/tools.md#dates-in-portable-tools)で同じ情報を渡す |
| アクセスを制限 | 信頼できるコンテキストでツールの `enabled` を設定 | 信頼できるコンテキストでツールの `enabled` を設定 |
| MCP 経由で書き込む | 保護対象のアクションにホストの承認を使用 | ホストの操作とジャーナルを使って[バージョン付きアクション](python/mcp.md#offer-a-change)を公開 |
| 変更を検討 | チャット用に `preview` だけを指定。独立した見積もりは読み取りとして登録 | チャット用に [`preview`](python/tools.md#preview-a-change) を指定。独立した見積もりは読み取りとして登録 |
| 承認と復旧 | バージョン付き実行、ロック付きストア、業務上の受領記録 | `contract_version`、固定の操作 ID、元のジャーナル |
| 会話を続ける | スレッドを使う | スコープ付きストアで ID を指定し[スレッドを開始または再開](python/conversations.md) |
| 回答を表示 | 出力スキーマを渡す | [戻り値の型](python/api.md#structured-answers)を渡し `result.output` を使う |
| 結果を制限 | `toModelOutput`、`paginate` | `@tool(kind=ToolKind.READ)` で[フィールドを選択してページ分割](python/tools.md#select-public-fields) |
| 編集を下書き | `ToolKind.Proposal` | [提案を登録](python/tools.md#draft-a-change) |
| 保留中の変更を取り消す | 割り込みを拒否 | `approved=False` で[割り込みを拒否](python/conversations.md#resume-an-action) |
| 画面にデータを提供 | Fetch のリクエストとレスポンス | [Starlette の JSON または SSE](python/api.md#agenthandle) |
| MCP を拡張 | サーバーオプションとカタログ | [公式 SDK のハンドラー](python/mcp.md#resources-and-prompts) |

TypeScript は Standard Schema を使用し、アプリ固有のリクエスト前処理に対応します。Python は[対応する型注釈](python/tools.md#define-inputs)を受け付け、独自の HTTP 解析はフレームワークに任せます。Python の読み取りの復旧では質問からやり直すため、読み取りや推論を繰り返すことがあります。書き込みの復旧には業務操作のジャーナルを使います。スレッドのストアとカーソルはバインディングごとに異なります。

未完了の操作は元の SDK とストレージで処理します。どちらもホストのデータベースと外部サービスをまたぐトランザクションは提供しません。

両 SDK は同じ[承認テストデータ](../test/fixtures/tool-contract/approval.v1.json)で[共通のツール仕様](tool-contract.md)を検証します。保存要件は [TypeScript](typescript/confirmation.md) と [Python](python/confirmation.md) を参照してください。
