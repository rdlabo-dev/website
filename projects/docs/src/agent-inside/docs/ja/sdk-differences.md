---
title: SDK の違い
---

どちらの SDK でも空席を検索し、書き込み前に承認を求められます。アプリとストレージに合う方を選んでください。

| 操作 | TypeScript | Python |
| --- | --- | --- |
| 検索を共有 | Core の読み取りを再利用 | `mcp` オプションで型付きの読み取りを再利用 |
| 関連する読み取りを確認 | Core が利用可能な読み取りから[フィールドの概要](typescript/tools.md#reviewing-related-reads)を生成できる | 組み込みの Chat Completions レビュー担当が[型付き関数](python/tools.md#validate-a-read-result)から同じ概要を取得して使用 |
| アクセスを制限 | カタログの権限かホストが選んだツールを使い、対象を確認 | `enabled` とリクエストコンテキストを使うか、`authorized_tools` で関数を選択 |
| MCP 経由の書き込み | 保護された操作にはホストの承認を消費 | ホストの操作とジャーナルを使って[バージョン付きアクション](python/mcp.md#offer-a-change)を公開 |
| 変更を試算 | カタログのプレビューを許可するか `previewOf(action)` を登録 | 独立した認可チェックを行い、[アクションから派生したプレビュー](python/tools.md#preview-a-change)を公開 |
| 承認と復旧 | バージョン付きの実行、ロックしたストア、業務処理の記録を使用 | `contract_version`、固定の操作 ID、元のジャーナルを使用 |
| 会話を継続 | スレッドを使用 | スナップショットまたはスコープ別のストアから[スレッドを開始・再開](python/conversations.md) |
| 回答を表示 | 出力スキーマを渡す | [戻り値の型](python/api.md#structured-answers)を渡し、`result.output` を使用 |
| 結果を制限 | `toModelOutput`、`paginate` | `@read` で[フィールドを選択し、ページ分割](python/tools.md#select-public-fields) |
| 編集の下書きを作成 | `ToolKind.Proposal` | [提案を登録](python/tools.md#draft-a-change) |
| 保留中の変更をキャンセル | 割り込みを拒否 | [該当する保留記録を指定してキャンセル](python/confirmation.md#cancel-before-dispatch) |
| 画面にデータを提供 | Fetch のリクエストとレスポンス | [Starlette の JSON または SSE](python/api.md#agenthandle) |
| MCP を拡張 | サーバーオプションとカタログ | [公式 SDK のハンドラー](python/mcp.md#resources-and-prompts) |

TypeScript は Standard Schema を使用し、アプリ固有のリクエスト前処理に対応します。Python は[対応する型注釈](python/tools.md#define-inputs)を受け付け、独自の HTTP 解析はフレームワークに任せます。Python の読み取りの復旧では質問からやり直すため、読み取りや推論を繰り返すことがあります。書き込みの復旧には業務操作のジャーナルを使います。スレッドのストアとカーソルはバインディングごとに異なります。

未完了の操作は元の SDK とストレージで処理します。どちらもホストのデータベースと外部サービスをまたぐトランザクションは提供しません。

両 SDK は同じ[承認テストデータ](../test/fixtures/tool-contract/approval.v1.json)で[共通のツール仕様](tool-contract.md)を検証します。保存要件は [TypeScript](typescript/confirmation.md) と [Python](python/confirmation.md) を参照してください。
