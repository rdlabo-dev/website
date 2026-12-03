---
title: "Embedded Payment Element"
---

iOS または Android アプリで注文内容と支払いボタンを Web 側に配置する場合は、Stripe のネイティブの Embedded Payment Element を使えます。利用者が支払い方法を選ぶと、必要な情報を入力するための Stripe のネイティブシートが開く場合があります。

## インストール

Payment 9.0.0 は、Capacitor 9 に対応した WebView Native UI Engine 1.2.0 を使用します。Android と Swift Package Manager では対応するネイティブ依存関係が自動的に解決されます。CocoaPods で埋め込み決済を使う場合は、対応するローカル Pod もインストールしてください。

```sh
npm install --save-exact @webview-native-ui/engine@1.2.0
```

Podfile 内の既存のアプリターゲットで、`capacitor_pods` の呼び出しの後に次の行を追加し、`npx cap sync ios` を実行します。プロジェクト構成が標準と異なる場合は、両方のパスを調整してください。

```ruby
pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
pod 'CapacitorCommunityStripe/Embedded', :path => '../../node_modules/@capacitor-community/stripe'
```

## Ionic のオーバーレイ

Ionic アプリで支払い方法の選択欄の上にモーダルやアラートなどを表示する場合は、アプリの依存関係に `@webview-native-ui/engine@1.2.0` を追加します。オーバーレイを初めて表示する前に、アプリの起動時に一度だけオーバーレイの追跡を有効にしてください。

```ts
import { enableSupportIonicOverlays } from '@webview-native-ui/engine/ionic';

enableSupportIonicOverlays();
```

## 選択欄のマウントと決済の確定

[Stripe の初期化](initialize.md)は一度だけ行います。バックエンドで注文合計を計算して PaymentIntent を作成し、そのクライアントシークレット、通貨の最小単位で表した金額、通貨を返してください。選択欄をマウントするときにも同じ値を使います。

```html
<div id="payment-methods" style="min-height: 1px"></div>
<button id="pay" disabled>Pay</button>
```

```ts
import { EmbeddedPaymentElement, EmbeddedPaymentElementEventsEnum, Stripe } from '@capacitor-community/stripe';

const host = document.querySelector<HTMLElement>('#payment-methods')!;
const pay = document.querySelector<HTMLButtonElement>('#pay')!;
const listener = await Stripe.addListener(EmbeddedPaymentElementEventsEnum.Change, ({ ready, height }) => {
  pay.disabled = !ready;
  if (height) host.style.height = `${height}px`;
});
const payment = await EmbeddedPaymentElement.create(host, {
  merchantDisplayName: 'My store',
  amount: order.amount,
  currency: order.currency,
  paymentIntentClientSecret: order.clientSecret,
});

pay.onclick = async () => {
  pay.disabled = true;
  const { paymentResult } = await payment.confirm();
  showPaymentStatus(paymentResult);
};
```

`create()` の完了を待ってマウント済みの要素を取得し、初期化時のエラーを処理してください。Change イベントの `ready` フラグで、`confirm()` を呼び出せるかどうかを判断できます。

iOS でリダイレクトを伴う支払い方法を使う場合は、`create()` に `returnURL` を渡し、アプリが受け取った URL を `Stripe.handleURLCallback()` に渡してください。[iOS の戻り先 URL の設定](initialize.md#redirect-based-payment-methods-on-ios)を参照してください。

Web では `create()` の Promise が Capacitor の `UNIMPLEMENTED` エラーで拒否されます。iOS と Android では一度に1つだけマウントし、置き換える前に `destroy()` の完了を待ちます。初期状態を受け取るには、`create()` を呼ぶ前に Change リスナーを登録してください。

ホストが表示されてからマウントします。メインドキュメント内にある、幅と高さがともに正の長方形のブロックを渡してください。空のブロックには上の例の最小高さを指定できます。辺はビューポートの軸に平行に保ち、Stripe が通知するコンテンツの高さに合わせてブロックを伸ばせるようにします。マウントは注文画面を閉じるまで有効です。Ionic が遷移時にページをキャッシュする場合も、画面を離れるときにリスナーと要素を両方解放してください。

```ts
await listener.remove();
await payment.destroy();
```

別のドキュメントに移動するとネイティブの選択欄は解放されます。戻る／進むキャッシュから決済画面を復元するときは、`pageshow` で `event.persisted` が true なら、選択欄を再度マウントしてください。

決済を確定すると、`paymentResult` に `EmbeddedPaymentElementEventsEnum` の Completed、Canceled、Failed のいずれかが返り、対応するイベントも発行されます。`EmbeddedPaymentElementEventsEnum.Failed` を購読すると、SDK のエラーメッセージを `{ error }` で受け取れます。

確定処理の途中で要素をアンマウントすると、確定処理の Promise は拒否され、プラグインはその結果イベントの配信を停止します。Stripe 側では決済が完了する可能性があります。

Android では、利用者の認証中に Activity が再作成されることがあり、復元した決済画面で確定結果を受け取れない場合があります。再作成後も注文 ID を保持し、支払いボタンを再び有効にする前に、元の PaymentIntent の状態をバックエンドに問い合わせてください。状態に応じて支払い済みまたは処理中と表示し、支払いが引き続き必要だとバックエンドで確認できた場合にだけ再試行を案内します。

確定結果はクライアント側の処理結果です。注文の履行処理は、署名を検証した Stripe Webhook を受けて実行してください。[サーバー連携](server-integration.md)を参照してください。

## 選択欄がアプリのバーと重ならないようにする

コンテンツが半透明のヘッダーやフローティングタブバーの下をスクロールする場合は、`create()` に `visibleArea` コールバックを渡し、使用可能な長方形をビューポートの CSS ピクセルで返します。ホストが静止していても、選択欄の配置はバーの動きに追従します。ネイティブの選択欄が表示され、タッチ入力を受け付けるのは、ホストと使用可能領域が重なる部分だけです。`undefined` を返すと、通常どおりビューポートとスクロールコンテナの範囲で切り取られます。

```ts
const payment = await EmbeddedPaymentElement.create(host, {
  ...paymentOptions,
  visibleArea: () => {
    const top = header.getBoundingClientRect().bottom;
    const bottom = tabBar.getBoundingClientRect().top;
    return { x: 0, y: top, width: window.innerWidth, height: Math.max(0, bottom - top) };
  },
});
```
