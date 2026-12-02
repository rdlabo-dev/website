---
title: "PaymentSheet"
code: ["/docs/stripe/payment-sheet/payment-sheet.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-createpaymentsheet","activeLine":{"payment-sheet.ts":[9,22]}},{"id":"2.-presentpaymentsheet","activeLine":{"payment-sheet.ts":[22,28]}},{"id":"3.-addlistener","activeLine":{"payment-sheet.ts":[4,8]}}]
sourceRevision: "2ef0f896a6b2286f80cef952b32ae1c8a7ce6140ef3014406df1847915897203"
---
PaymentSheet 能够在一份报告中收集所有支付信息，并确认支付意向。如果您需要先进行卡片审核，然后再进行确认步骤，可以使用[PaymentFlow](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/payment-flow)工具。

[![Image from Gyazo](https://i.gyazo.com/4356878ec43a90178ec3d831d6b47b10.gif)](https://gyazo.com/4356878ec43a90178ec3d831d6b47b10)

立即收款请使用 [PaymentIntent](https://stripe.com/docs/payments/payment-intents)；保存付款方式供日后使用请用 [SetupIntent](https://stripe.com/docs/payments/save-and-reuse?platform=web)。应在服务器端创建这些对象。参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。

## 平台支持

| 平台 | PaymentSheet |
| --- | --- |
| iOS | 原生 Stripe PaymentSheet |
| Android | 原生 Stripe PaymentSheet |
| Web | `stripe-pwa-elements` 银行卡模态窗口 |

Web 不会渲染原生 PaymentSheet。在 Web 上，`createPaymentSheet` 使用 `paymentIntentClientSecret` 和可选的 `withZipCode`；当前 Web 实现不支持 SetupIntent，并会忽略 `defaultBillingDetails`、`shippingDetails`、`billingDetailsCollectionConfiguration`、`enableApplePay`、`enableGooglePay`、`style` 和 `returnURL` 等原生平台专用选项。

## 1. createPaymentSheet

从后端获取可安全交给客户端的密钥，然后调用 `createPaymentSheet`。插件不会访问 Stripe 的私密 API。可使用 `HttpClient`、`fetch` 或其他 HTTP 客户端。

在 iOS 和 Android 上，`paymentIntentClientSecret` 与 `setupIntentClientSecret` **必须且只能提供一个**。在 Web 上请提供 `paymentIntentClientSecret`。`customerId` 和 `customerEphemeralKeySecret` 可一起省略；如果设置 `customerId`，就必须同时设置 `customerEphemeralKeySecret`。没有 Customer 的 PaymentIntent 也有效，可参阅[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration) 中的 `intent/without-customer` 示例响应。

```ts
import { firstValueFrom } from 'rxjs';
import { PaymentSheetEventsEnum, Stripe } from '@capacitor-community/stripe';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createPaymentSheet({
  paymentIntentClientSecret: paymentIntent,
  customerId: customer,
  customerEphemeralKeySecret: ephemeralKey,
  merchantDisplayName: 'rdlabo',
});
```

<!-- !::createPaymentSheet:: -->

<!-- !::CreatePaymentSheetOption:: -->

可选的原生设置包括 `style`（`alwaysLight` 或 `alwaysDark`，仅限 iOS）、配套使用的 `enableApplePay` 和 `applePayMerchantId`、`enableGooglePay`，以及账单信息收集选项。在 iOS 上为 PayPal、3D Secure 等重定向类付款方式配置 `returnURL` 和 `handleURLCallback`。如果没有返回 URL，Stripe 不会提供原本可用的重定向类付款方式。参见 [iOS 上的重定向类付款方式](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios)。`withZipCode` 仅适用于 Web。对于 SetupIntent，如果 `enableGooglePay` 为 true，则必须提供 `currencyCode`。

从 v8.3.0 起，在创建选项中设置 `allowsDelayedPaymentMethods: true` 即可在 iOS 和 Android 上启用符合条件的 ACH、SEPA Debit 等延迟结算方式。默认值为 `false`；此选项对 Web 无效。请在 Stripe 中启用相关方式并相应配置 Intent。即使结果为 `Completed`，也可能仍在处理付款；收到付款成功的 webhook 后才可履约。参见 [Stripe 延迟结算方式指南](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios&type=payment#handle-post-payment-events)。

## 2. presentPaymentSheet

仅在`createPaymentSheet`操作成功之后，才调用`presentPaymentSheet`函数。

```ts
const result = await Stripe.presentPaymentSheet();
if (result.paymentResult === PaymentSheetEventsEnum.Completed) {
  // 这里只更新界面。履行订单之前，请在服务器上通过 webhook 确认付款成功。
}
```

Web 上取消操作时，Promise 会以 `paymentResult: PaymentSheetEventsEnum.Canceled` 正常完成；除 `catch` 外也应处理这个结果。`Canceled` 表示顾客关闭了面板，`Failed` 表示错误。两者都不能作为履约依据。

<!-- !::presentPaymentSheet:: -->

<!-- !::PaymentSheetResultInterface:: -->

## 3. addListener

在应用启动时、展示支付界面之前注册一次结果监听器。Android Activity 重建后，请优先通过事件获取结果，而非依赖 Promise。详见[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

```ts
await Promise.all([
  Stripe.addListener(PaymentSheetEventsEnum.Completed, () => {
    console.log('PaymentSheetEventsEnum.Completed');
  }),
  Stripe.addListener(PaymentSheetEventsEnum.Canceled, () => {
    console.log('PaymentSheetEventsEnum.Canceled');
  }),
  Stripe.addListener(PaymentSheetEventsEnum.Failed, (error) => {
    console.log('PaymentSheetEventsEnum.Failed', error);
  }),
]);
```

<!-- !::PaymentSheetEventsEnum:: -->

## 参考

- [接收付款（iOS）](https://stripe.com/docs/payments/accept-a-payment?platform=ios)
- [接收付款（Android）](https://stripe.com/docs/payments/accept-a-payment?platform=android)
