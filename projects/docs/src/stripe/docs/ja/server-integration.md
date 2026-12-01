---
title: "サーバー連携"
code: []
scrollActiveLine: []
---

`@capacitor-community/stripe` が受け取るのは、クライアントへ安全に渡せる値だけです。バックエンドでは Stripe のシークレットキーを使って PaymentIntent、SetupIntent、Customer、一時キーを作成します。プラグインがシークレット API を直接呼ぶことはありません。

## シークレットキーをサーバーに限定する

`sk_live_...` と `sk_test_...` はサーバーだけで管理します。アプリへ渡すのは、`Stripe.initialize` または Android Google Pay のメタデータで使用する公開可能キーだけです。Capacitor の設定、ソース管理、クライアントログへシークレットキーを含めないでください。

## リクエストの認証と注文の検証

サーバーでアプリの利用者を認証し、対応する Customer を特定します。クライアントから送られた金額や Customer ID をそのまま使わず、サーバーが管理する商品・注文データから金額と通貨を決定します。決済作成の再試行は冪等にし、注文状態を変更する前に Webhook の署名を検証してください。

デモのエンドポイントは以下の形式で応答します。公開テストルートには本番用の認証や注文に対するアクセス権の検証がないため、レスポンス形式を利用しつつ、本番側でこれらの検証を実装してください。

## クライアントシークレット

すぐに課金する場合は [PaymentIntent](https://stripe.com/docs/payments/payment-intents)、支払い方法を後で使うために保存する場合は [SetupIntent](https://stripe.com/docs/payments/save-and-reuse) を作成します。アプリへ返すのは Intent の**クライアントシークレット**です。シークレットキーや未加工の Charge を返してはいけません。

Customer の一時キーは任意です。PaymentSheet または PaymentFlow に保存済みの支払い方法を表示する場合、Customer ID と組み合わせて使用します。`customerId` を渡す場合は `customerEphemeralKeySecret` も必要です。Customer を持たない PaymentIntent も有効です。

サーバーのフィールドを次のプラグインオプションへ対応させます。

| サーバーのフィールド | プラグインオプション |
| --- | --- |
| `paymentIntent` | `paymentIntentClientSecret` |
| `setupIntent` | `setupIntentClientSecret` |
| `ephemeralKey` | `customerEphemeralKeySecret` |
| `customer` | `customerId` |

## レスポンス形式

Customer を持つ PaymentIntent:

```json
{
  "paymentIntent": "pi_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

Customer を持つ SetupIntent:

```json
{
  "setupIntent": "seti_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

Customer を持たない PaymentIntent:

```json
{
  "paymentIntent": "pi_..._secret_..."
}
```

Apple Pay は PaymentIntent のクライアントシークレットを使用します。Web の Google Pay も PaymentIntent を使用します。Android では、歴史的に `paymentIntentClientSecret` と命名されたオプションへ SetupIntent のクライアントシークレットを渡すこともできます。ネイティブの PaymentSheet と PaymentFlow は Customer の有無にかかわらず、どちらの Intent も受け付けます。現在の Web PaymentSheet は PaymentIntent のみ、Web PaymentFlow は両方の Intent に対応します。

## Webhook を正とする

端末の `Completed` は UI の通知であり、Stripe が資金を回収した証拠ではありません。たとえば署名を検証した `payment_intent.succeeded` [Stripe Webhook](https://docs.stripe.com/webhooks) を使うなど、サーバーで支払い成功を確認した後にのみ商品の発送やサービスの提供を行ってください。`setup_intent.succeeded` は将来の利用に備えて支払い方法が保存されたことを意味し、支払いが行われたことは意味しません。

`Canceled` は利用者がシートを閉じた状態です。`Failed` と `FailedToLoad` はエラーとして扱います。以前の Intent を確認できなくなった場合は、新しい Intent を作成してから再試行してください。

上記のレスポンスを返す公式デモサーバーは [capacitor-community/stripe/demo/server](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/server) にあります。
