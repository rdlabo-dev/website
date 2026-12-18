---
title: "実行例"
sourceRevision: 055e3d56c7e3cb0d968d6d58f768b1f4f5a52038199103c683c7742f5cbef5dd
---

リポジトリのルートで `npm ci` を実行してください。表の例ではローカルデータを使用し、モデルの応答をスクリプトで制御します。

| 試したいこと | リポジトリのルートで実行 | 確認する内容 |
| --- | --- | --- |
| [テーブルの利用可能状況](../../examples/typescript/tables.mjs) | `node examples/typescript/tables.mjs` | ChatとMCPの両方が、4人のゲストの場合、午後7時または8時を返します。 |
| [予約変更](../../examples/typescript/approval.mjs) | `node examples/typescript/approval.mjs` | MCPを上書きし、アプリで確認した後、同じ決定を再試行してください。SQLiteが、1つの変更を記録していることを確認してください。 |
| [音楽ライブラリ](../../examples/typescript/music.mjs) | `node examples/typescript/music.mjs` | 2人の聴衆が、同じ質問をしています。ChatとMCPは、それぞれ、現在のリスナーが最後に保存した曲を返します。 |
| [チャットのみ](../../examples/typescript/example.mjs) | `npm run example` | エージェントは `stock` を呼び出して本数を答えます。 |
| [MCP のみ](../../examples/typescript/mcp.mjs) | `npm run example:mcp` | 公式のクライアントリストには、`stock`というモデルが含まれています。 |
| [チャットとMCPを、共通のツールを使って行います。](../../examples/typescript/support/inventory.mjs) | `npm run example && npm run example:mcp` | どちらも、同じ`tools`マップをインポートしています。赤い数値を一度変更し、その後、再度実行してください。 |
| [共有権限を持って、MCPとチャットしましょう。](../../examples/typescript/shared.mjs) | `npm run example:shared` | ログインしているユーザーと、特定の範囲を対象とするトークンは、同じインベントリポリシーを使用します。 |
| [サーバーとデバイスの履歴](../../examples/typescript/history.mjs) | `node examples/typescript/history.mjs` | 新しい情報を得ることと、何度もページをめくってから得られた以前の答えとを比較してみましょう。 |
| [レストランの注文量の推定値](../../examples/typescript/restaurant/) | `node examples/typescript/restaurant/index.mjs` | HTTPとMCPの2つの注文の見積もりを確認してください。ここでは、それぞれのビジネス部門とトークンに関する予算が分けて記載されています。 |

サーバー連携のためには、[Workers Honoを搭載したAIハンドラー](providers/cloudflare.md#use-the-handler-with-hono)や[NestJS 在庫デモ](../../examples/typescript/serverless-nestjs/README.md#inventory-demo)を試してみてください。どちらのガイドにも、地元の人々が実際に行うチェックシステムがあり、その際には、シナリオに基づいた対応が行われます。

## 共有権限を確認する

ログインしているユーザーと、スコープMCPトークンは、共に`red: 12 bottles`を見ることができます。`npm run example:shared -- shortage`を使って、もう一度読んでみてください。どちらの経路を通っても、20本のボトルを目標とする場合、結果は`{"sku":"red","missing":8}`となります。自分で検索を試してみるには、[staff-tools.mjs](../../examples/typescript/support/staff-tools.mjs)内の`shortage`の横に「read」という文字を追加し、その名前を`--`の後に記入してください。オフラインモデルが選択した読み取りに `{ sku: 'red' }` を渡します。どちらの読み方でも、`inventory.read`が必要です。MCPというトークンは、そのような権限のみを与えます。

`npm run playground -- --shared shortage`を使用して、同じSKUをリアルタイムで読み取りしてみてください。自然言語の場合、`npm run playground -- --shared --openrouter`または`npm run playground -- --shared --vercel`は、共有されているツールを持った**有料リクエスト**を送信します。合成データのみを使用してください。この例では、デモユーザーとしてサインインしています。別のプロジェクトの場合は、まず[プロバイダーの依存関係](providers/README.md)をインストールしてください。

## プレイグラウンドを試す

`npm run playground`を実行し、`red`または`blue`を入力してください。その後、`/new`を押して再開するか、`/exit`を押して終了します。[オフラインのテストデータ](../../examples/typescript/support/local-provider.mjs)は、文字通りのSKUを受け入れます。常に承認し、トークン数をシミュレートします。

自然言語の場合は、対応するサーバーキーを設定し、`npm run playground -- --openrouter`または`npm run playground -- --vercel`を明示的に実行してください。これらのモードたちです。**有料のリクエストを作成する**「赤ワインは何本？」に続いて「そのうち 6 本を使うと残りは何本？」と尋ねてみてください。

## 予約のサンプルを本番環境に導入する

この予約の例では、1人のゲストと1件の予約があります。このシステムでは、プロセス内で使用されるクライアントがHTTPであり、また、プライベートディレクトリも使用されています。各承認の試みごとに、SQLiteが再開され、新しいエージェントでスレッドが再読み込まれます。

| 境界 | デモを置き換えてください。 | 発売前に確認してください。 |
| --- | --- | --- |
| ユーザーの識別 | 各リクエストごとに、[セッションと現在の権限を解決する](http.md#per-user-tool-permissions)が1つずつ存在します。選択した予約に、このサービスを接続してください。 | 他のユーザーは、その内容を引用したり、要約したりすることはできません。閲覧専用のトークンでは、そのアクションをリストアップしたり、実行したりすることはできません。 |
| 確認 | UI上で、対象物や変更内容、警告情報を表示します。[保存されているコマンドをまとめてください。](confirmation.md)は、明確な決定に基づいて行われます。 | クリックする前に、価格を変更してください。ゲストは、データを保存する前に、新しい条件を確認する必要があります。 |
| 永続化 | [ワーカー間で排他制御できる永続ストア](confirmation.md#storage-and-failure-recovery) を使います。サービスを呼び出す前に実行権の取得を保存します。 | ワーカーを再起動し、その決定を再実行してください。保存済みの処理結果と予約のバージョンを確認します。 |
| 業務データの書き込み | 変更と一意な処理記録の保存と同じトランザクションで、現在の所有権とバージョンを確認します。 | コミット後に、その応答を失うことになる。[処理結果の記録を照合する](confirmation.md#reconcile-an-uncertain-write) を再試行する前に。 |

このワークフローでは、MCPを読み取り専用の状態にしておきます。MCPを通じて確認された書き込みが行われるようにするため、[ホスト側で独自の承認を取得して消費する必要があります](../../sdk/typescript/mcp/README.md#host-approval)が必要です。チャットの決定は、元のスレッドに属しています。

## 訂正の処理を確認する

チェックアウトから`npm run demo`を実行してください。このシナリオでは、問題文が「赤色」を求めているにもかかわらず、青色が提案されています。レビュアーは、インベントリツールが実行される前に、何か修正が必要かどうかを確認してほしいと要求しています。

```text
How many red bottles are in stock?
routine (rejected arguments) → routine (accept) → called stock → routine (accept)
12 red bottles in stock. · 25 tokens
Rejected blue before execution. Inventory reads: red
```

25個のシミュレーションされたトークンには、却下された試みも含まれています。その後、デモンストレーションは、後続の要求に対して応答し、未確認の書き込みをブロックし、予算を超えるような要求を阻止します。

アプリ内の修正内容を確認するには、[実行状況の監視](api.md#observing-a-run)を参照してください。一連の連携については、[レストランアプリ](restaurant.md)でチャット、独自画面、MCP の間で在庫検索を共有する方法を参照してください。
