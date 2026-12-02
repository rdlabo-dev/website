---
title: "PaymentFlow"
code: ["/docs/stripe/payment-flow/payment-flow.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-createpaymentflow","activeLine":{"payment-flow.ts":[9,23]}},{"id":"2.-presentpaymentflow","activeLine":{"payment-flow.ts":[23,27]}},{"id":"3.-confirmpaymentflow","activeLine":{"payment-flow.ts":[27,33]}},{"id":"4.-addlistener","activeLine":{"payment-flow.ts":[4,8]}}]
sourceRevision: "01952aa2aa51dc02de4b479714421c9d37805d9d52b0c6f5b9f2a1607df92e75"
---
PaymentFlow 将收款与确认操作分离开来。`presentPaymentFlow`负责收集付款信息，并返回一个待处理的卡片信息。`confirmPaymentFlow`则负责在稍后的阶段确认付款操作，通常是在经过审核之后。

[![Image from Gyazo](https://i.gyazo.com/736450bb2e267eab0bba578e366fcba5.gif)](https://gyazo.com/736450bb2e267eab0bba578e366fcba5)

使用 [PaymentIntent](https://stripe.com/docs/payments/payment-intents) 或 [SetupIntent](https://stripe.com/docs/payments/save-and-reuse?platform=web)，并在服务器上创建对象。参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。

## 平台支持

| 平台 | PaymentFlow |
| --- | --- |
| iOS | 原生 PaymentSheet.FlowController |
| Android | 原生 PaymentSheet.FlowController |
| Web | `stripe-pwa-elements` 银行卡模态窗口 |

Web 支持 `paymentIntentClientSecret` 或 `setupIntentClientSecret`，并可选传入 `withZipCode`。`defaultBillingDetails`、`shippingDetails`、`billingDetailsCollectionConfiguration`、`enableApplePay`、`enableGooglePay`、`style` 和 `returnURL` 等原生平台专用选项在 Web 上会被忽略。

## 1. createPaymentFlow

从后端获取可安全交给客户端的密钥，然后调用 `createPaymentFlow`。`paymentIntentClientSecret` 与 `setupIntentClientSecret` **必须且只能提供一个**。`customerId` 和 `customerEphemeralKeySecret` 可一起省略；如果设置 `customerId`，就必须同时设置 `customerEphemeralKeySecret`。

```ts
import { firstValueFrom } from 'rxjs';
import { PaymentFlowEventsEnum, Stripe } from '@capacitor-community/stripe';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createPaymentFlow({
  paymentIntentClientSecret: paymentIntent,
  customerEphemeralKeySecret: ephemeralKey,
  customerId: customer,
  merchantDisplayName: 'rdlabo',
});
```

<!-- !::createPaymentFlow:: -->

<!-- !::CreatePaymentFlowOption:: -->

在 iOS 上，为 PayPal、3D Secure 以及其他需要重定向的支付方式配置 `returnURL` 和 `handleURLCallback`。没有返回 URL 时，即使满足其他条件，Stripe 也不会提供这些支付方式。请参阅 [iOS 上需要重定向的支付方式](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios)。

从 v8.3.0 起，在创建选项中设置 `allowsDelayedPaymentMethods: true` 即可在 iOS 和 Android 上启用符合条件的 ACH、SEPA Debit 等延迟结算方式。默认值为 `false`；此选项对 Web 无效。请在 Stripe 中启用相关方式并相应配置 Intent。即使结果为 `Completed`，也可能仍在处理付款；收到付款成功的 webhook 后才可履约。参见 [Stripe 延迟结算方式指南](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios&type=payment#handle-post-payment-events)。

## 2. presentPaymentFlow

仅在 `createPaymentFlow` 成功后调用 `presentPaymentFlow`。返回的 `cardNumber` 是掩码值，Intent 此时尚未确认。

```ts
const presentResult = await Stripe.presentPaymentFlow();
console.log(presentResult); // { cardNumber: "●●●● ●●●● ●●●● ****" }
```

<!-- !::presentPaymentFlow:: -->

如果顾客取消，Promise 会被拒绝，或触发 `Canceled` 事件。必须先收到 `Created` 或 `presentPaymentFlow` 的成功结果，才能调用 `confirmPaymentFlow`。

## 3. confirmPaymentFlow

```ts
const confirmResult = await Stripe.confirmPaymentFlow();
if (confirmResult.paymentResult === PaymentFlowEventsEnum.Completed) {
  // 这里只更新界面。履行订单之前，请在服务器上通过 webhook 确认付款成功。
}
```

<!-- !::confirmPaymentFlow:: -->

<!-- !::PaymentFlowResultInterface:: -->

将 `Canceled` 视为取消，`Failed` 视为错误。两者都不能单独作为履约依据。

## 4. addListener

在应用启动时注册一次结果监听器。Android Activity 重建后，优先通过事件（包括 `Created`）获取结果，而非依赖 Promise。详见[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

```ts
await Promise.all([
  Stripe.addListener(PaymentFlowEventsEnum.Created, (info) => {
    console.log(info.cardNumber);
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Completed, () => {
    console.log('PaymentFlowEventsEnum.Completed');
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Canceled, () => {
    console.log('PaymentFlowEventsEnum.Canceled');
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Failed, (error) => {
    console.log('PaymentFlowEventsEnum.Failed', error);
  }),
]);
```

<!-- !::PaymentFlowEventsEnum:: -->

## 参考

- [在自己的界面中完成支付（iOS）](https://stripe.com/docs/payments/accept-a-payment?platform=ios&ui=payment-sheet#ios-flowcontroller)
- [在自己的界面中完成支付（Android）](https://stripe.com/docs/payments/accept-a-payment?platform=android&ui=payment-sheet#android-flowcontroller)
