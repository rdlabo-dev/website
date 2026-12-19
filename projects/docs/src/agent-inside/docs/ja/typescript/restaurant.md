---
title: "レストランアプリとアシスタントの連携"
sourceRevision: ea0597876d37943e6f6a28ddd8d4a63777e3cd810557df26db8621c2293012b3
---

店長がチャット、画面、MCP クライアントのいずれかでワインの在庫を確認します。同じレストランならどの経路でも同じ在庫数が返るよう、検索処理を共有します。表示方法は[画面](screen.md)側で決めます。

## ローカルで連携を試す

このリポジトリで `npm ci` と `npm run example:shared` を実行します。[チャットと MCP の例](../../examples/typescript/shared.mjs)は両方の入口で同じ[在庫ツール](../../examples/typescript/support/staff-tools.mjs)を使います。どちらのクライアントも同じ SKU の数量を返します。

独自画面の [inventoryScreen](../../examples/typescript/screen.mjs) でも同じ検索を使います。画面は MCP が返すのと同じ検証済みフィールドから回答を下書きします。この例は [Workers AI](providers/cloudflare.md) を使います。

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';

// 認証後に呼び出し、在庫を認可済みテナントに紐付けます。
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider);
  return screen.handle(request, {
    context: { inventory: session.inventory, canReadInventory: session.canReadStock },
  });
}
```

JSONのPOSTメッセージを`{"message":"How many red bottles?"}`と共に送信してください。オプションで指定されるテキスト例では、表示されるテキストとモデルのコンテキストが別々に保持されています。`node --test test/shared.test.mjs` を実行してスクリプトで制御する Workers バインディングで HTTP ハンドラーを試し、アクセスの絞り込みと履歴からの抽出をオフラインで検証します。

## レストランでの処理の流れ

レストランのマネージャーが、何本注文されたかを尋ねてから、日付を修正します。有効な日付であっても、実際には間違った日を指している可能性があります。注文の数を数える際には、マネージャーがアクセスできる場所や、どの記録が注文としてカウントされるかが重要です。

1. **その要求を承認します。** このレストラン向けのアプリは、WorkersAIを利用して、利用制限をチェックし、組織の予算を考慮して動作します。レストランアプリは店舗への所属を確認し、閲覧可能なレコードを決めます。
2. **ツールを選択して、チェックしてください。** Agent Inside は難易度と読み取り候補を Jev に問い合わせてリクエストを振り分け、提案された呼び出しを会話と照合してレビューします。もし、レビューで昨日の日付が表示される場合、ループ内で修正を要求することができます。そうすれば、注文を照会する前に修正が行われることになります。
3. **承認された記録から数えてください。** この注文ツールは、レストランアプリの数量や事前の注文結果に関する規則を適用します。以前の回答だけでは、今日の数値を確定することはできません。
4. **引き渡しと説明。** Coreは、モデルのコンテキストを管理し、提出された回答をチェックし、使用状況を記録し、JSONやストリーミング配信の処理を行います。そのレストラン向けのアプリには、暗号化されたデータの保存機能があります。また、請求期間や最終的なユーザーインターフェースも備わっています。

選択済みの予約については[画面での提案](screen.md#custom-requests)をご覧ください。

この例ではコードの処理経路を説明します。[Playground の Walkthrough](examples.md#inspect-a-correction) では、あらかじめ用意したシナリオに沿って訂正を行うため、実際のレビュー精度は予測できません。
