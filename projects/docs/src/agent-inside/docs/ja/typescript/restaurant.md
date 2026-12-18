---
title: "レストランアプリとアシスタントの連携"
sourceRevision: 9f03a647d7a31c26d7e1ce3e551a3c7cd19948ee372f2ae2e717aefc2e2a9579
---

店長がチャット、画面、MCP クライアントのいずれかでワインの在庫を確認します。同じレストランならどの経路でも同じ在庫数が返るよう、検索処理を共有します。表示方法は[画面](screen.md)側で決めます。

## ローカルで連携を試す

このリポジトリ内で、`npm ci`と`npm run example:shared`を実行してください。[チャットと、MCP件の例](../../examples/typescript/shared.mjs)は、2つのエントリポイントの両方に1つの[許可を得たインベントリ管理ツール](../../examples/typescript/support/staff-tools.mjs)を使用しています。両方のクライアントから、同じSKUに対するカウント値が返されています。

カスタムスクリーンの場合、[inventoryScreen](../../examples/typescript/screen.mjs)は同じルックアップを使用します。`draftReply`は、MCPに返されるデータを変更することなく、書式設定の指示を提供します。[Workers AI](providers/cloudflare.md)のような構造化されたプロバイダーを使用してください。オフラインチャットのフレームワークでは、AI SDKモデルが使用されているため、このスクリーンハンドラーを実行することはできません。

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';
import { Permission } from './examples/typescript/support/staff-tools.mjs';

// 認証後に呼び出されます。在庫をアクセスが許可されたテナントに紐付けます。
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider, () => ({
    context: { inventory: session.inventory },
    permissions: session.canReadStock ? [Permission.Read] : [],
  }));
  return screen.handle(request);
}
```

JSONのPOSTメッセージを`{"message":"How many red bottles?"}`と共に送信してください。オプションで指定されるテキスト例では、表示されるテキストとモデルのコンテキストが別々に保持されています。`node --test test/shared.test.mjs` を実行してスクリプトで制御する Workers バインディングで HTTP ハンドラーを試し、アクセスの絞り込みと履歴からの抽出をオフラインで検証します。

## レストランでの処理の流れ

レストランのマネージャーが、何本注文されたかを尋ねてから、日付を修正します。有効な日付であっても、実際には間違った日を指している可能性があります。注文の数を数える際には、マネージャーがアクセスできる場所や、どの記録が注文としてカウントされるかが重要です。

1. **その要求を承認します。** このレストラン向けのアプリは、WorkersAIを利用して、利用制限をチェックし、組織の予算を考慮して動作します。レストランアプリは店舗への所属を確認し、閲覧可能なレコードを決めます。
2. **ツールを選択して、チェックしてください。** Agent Inside は難易度と読み取り候補を Jev に問い合わせてリクエストを振り分け、提案された呼び出しを会話と照合してレビューします。もし、レビューで昨日の日付が表示される場合、ループ内で修正を要求することができます。そうすれば、注文を照会する前に修正が行われることになります。
3. **承認された記録から数えてください。** この注文ツールは、レストランアプリの数量や事前の注文結果に関する規則を適用します。以前の回答だけでは、今日の数値を確定することはできません。
4. **引き渡しと説明。** Coreは、モデルのコンテキストを管理し、提出された回答をチェックし、使用状況を記録し、JSONやストリーミング配信の処理を行います。そのレストラン向けのアプリには、暗号化されたデータの保存機能があります。また、請求期間や最終的なユーザーインターフェースも備わっています。

そのレストランアプリでは、[カスタムリクエスト](screen.md#custom-requests)を使用しています。というのも、選択された予約やアクションカードには、それぞれ特定の意味があるからです。テキストと会話の履歴だけで十分なチャットを行いたい場合は、[インベントリサーバー](../../examples/typescript/server.mjs)から始めてください。

この例ではコードの処理経路を説明します。[Playground の Walkthrough](examples.md#inspect-a-correction) では、あらかじめ用意したシナリオに沿って訂正を行うため、実際のレビュー精度は予測できません。
