---
title: "実行例"
sourceRevision: cb4ad985cbba2a16714e2f76f92be962dbca97acae6f265c96d20a9336302df9
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) を開き、**TypeScript** と **Mock model** を選びます。API キーは不要です。

**Restaurant** では自動的に 4 人分の空席を検索します。**5 guests** を選び、**Inspector → Model** で 2 回の呼び出しを比較してください。引数 `guests` が 4 から 5 に変わり、空席のある時間は 20 時だけになります。

**Inventory** で **Red**（12 本）、**Blue**（8 本）、**Rosé**（0 本）を比較します。

## 2 つの読み取りを比較する

**Shared** で **Stock red**（在庫 12 本）と **Shortage red**（20 本まであと 8 本）を比較します。どちらの読み取りでも、同じスタッフ権限をシミュレートしています。**Chat** から **MCP** に切り替え、同じツールとその公開用の入出力を比較します。**Server setup** を選ぶと、サーバーがツールを受け取る仕組みを確認できます。JSON はビルド時に `tools/list` から取得します。続ける前に **Chat** に戻ってください。

## 訂正の流れを確認する

**Walkthrough** を選びます。最初の質問では赤の在庫本数を尋ねます。**Reviewer** には、青を検索する提案が却下され、赤に訂正されたことが表示されます。**Events** では、在庫ツールの実行が 1 回だけだったことを確認できます。**Reserve** を選ぶと、変更を保存する前に処理が止まる様子を確認できます。

アプリ内で訂正の流れを追うには、[実行を監視](api.md#observing-a-run)します。統合例として、[レストランアプリ](restaurant.md)がチャット、独自の画面、MCP で在庫検索を共有する仕組みを確認してください。

## 予約の例を本番環境に導入する

アプリで予約を変更する場合は、書き込みを許可する前に次の各項目を検証してください。

| 確認項目 | 実装 | 公開前に検証すること |
| --- | --- | --- |
| 本人確認 | リクエストごとに[セッションと現在の権限を確認](http.md#per-user-tool-permissions)します。サービスを選択した予約に紐付けます。 | 別のユーザーが見積もりや操作の再開を行えないこと。閲覧専用トークンではアクションの一覧取得も実行もできないこと。 |
| 確認 | UI に対象、変更内容、警告を表示します。明示的な判断を受けて[保存済みのコマンドを再開](confirmation.md)します。 | クリック前に料金を変更し、保存前に利用者が新しい条件を確認できること。 |
| 永続化 | [ワーカー間でロックを共有する永続ストア](confirmation.md#storage-and-failure-recovery)を使います。サービスを呼び出す前に実行権の取得を記録します。 | ワーカーを再起動し、同じ判断を再送して、処理結果と予約のバージョンを確認します。 |
| 業務データの書き込み | 現在の所有者とバージョンの確認、変更、固有の処理結果の記録をアトミックに行います。 | コミット後に応答が失われる状況を再現し、再試行前に[処理結果を照合](confirmation.md#reconcile-an-uncertain-write)します。 |

このワークフローでは MCP を読み取り専用にします。MCP 経由で承認済みの書き込みを許可する場合、[ホストが独自に承認を取得して消費する必要があります](../../sdk/typescript/mcp/README.md#host-approval)。チャットでの判断は元のスレッドに紐付きます。

## ローカルで実行する

最初にリポジトリのルートで `npm ci` を実行します。

- `npm run example:mcp` で [MCP クライアントから在庫ツールを一覧表示して呼び出します](../../examples/typescript/mcp.mjs)。
- `npm run example:shared` で[チャットと MCP の権限を比較](../../examples/typescript/shared.mjs)します。
- [NestJS アプリを接続](../../examples/typescript/serverless-nestjs/README.md#inventory-demo)するか、[Workers で Hono を使います](providers/cloudflare.md#use-the-handler-with-hono)。
