---
title: "ApplePay"
code: ["/docs/stripe/apple-pay/apple-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-isapplepayavailable","activeLine":{"apple-pay.ts":[4,10]}},{"id":"2.-createapplepay","activeLine":{"apple-pay.ts":[15,31]}},{"id":"3.-presentapplepay","activeLine":{"apple-pay.ts":[31,37]}},{"id":"4.-addlistener","activeLine":{"apple-pay.ts":[11,14]}}]
sourceRevision: "c92b0ff8010840d7cc2ec6d6000bdb2d51aaa25b6fca4bef53ca857f27c1fa75"
---
Apple Pay 可在一次界面展示中确认 PaymentIntent。

https://stripe.com/docs/apple-pay

[![Image from Gyazo](https://i.gyazo.com/d632147e6d3b33dcc8e28f3ecc898a99.gif)](https://gyazo.com/d632147e6d3b33dcc8e28f3ecc898a99)

## 平台支持

| 平台 | Apple Pay                                      |
| -------- | ---------------------------------------------- |
| iOS      | 原生 `STPApplePayContext`                    |
| Android  | 未实现                                |
| Web      | Payment Request Button（`stripe-pwa-elements`） |

`updateApplePaySheet`以及运输信息更新的功能仅适用于 iOS 系统。对于`updateApplePaySheet`功能，网络请求会被视为未实现。而 Android 系统则拒绝处理`isApplePayAvailable`、`createApplePay`和`presentApplePay`这些请求。

## 准备配置

- 注册 Apple Merchant ID
- 创建 Apple Pay 证书
- 在 Xcode 中启用 Apple Pay

https://stripe.com/docs/apple-pay#merchantid

`createApplePay` 的 `merchantIdentifier` 必须与 [Apple Developer](https://developer.apple.com/account/resources/identifiers/add/merchant) 账户和 Xcode 中注册的商户 ID 相同。此处不要传入 `merchantDisplayName`；该选项属于 PaymentSheet 和 PaymentFlow。

## 1. isApplePayAvailable

创建请求前先检查设备。Apple Pay 可用时 Promise 正常完成，不可用时则被拒绝。

```ts
import { ApplePayEventsEnum, Stripe } from '@capacitor-community/stripe';

try {
  await Stripe.isApplePayAvailable();
} catch {
  return;
}
```

<!-- !::isApplePayAvailable:: -->

## 2. createApplePay

`paymentSummaryItems.amount` 使用主要货币单位：`10.99` 表示 10.99 美元。Stripe 服务端 PaymentIntent 使用最小货币单位（同一笔美元金额对应 `1099`）。请确保界面显示的总额和后端 Intent 的金额一致。

从后端获取 PaymentIntent 客户端密钥，参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。随后传入 `paymentIntentClientSecret`、`paymentSummaryItems`、`merchantIdentifier`、`countryCode` 和 `currency`。

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createApplePay({
  paymentIntentClientSecret: paymentIntent,
  paymentSummaryItems: [
    {
      label: 'Product Name',
      amount: 10.99,
    },
  ],
  merchantIdentifier: 'merchant.com.getcapacitor.stripe',
  countryCode: 'US',
  currency: 'USD',
});
```

<!-- !::createApplePay:: -->

<!-- !::CreateApplePayOption:: -->

`requiredShippingContactFields` 向 Apple Pay 请求邮寄地址、电话号码、电子邮箱或姓名。`allowedCountries` 会拒绝不在列表中的配送目的地国家或地区。

## 3. presentApplePay

```ts
const result = await Stripe.presentApplePay();
if (result.paymentResult === ApplePayEventsEnum.Completed) {
  // 这里只更新界面。履行订单之前，请在服务器上通过 webhook 确认付款成功。
}
```

<!-- !::presentApplePay:: -->

<!-- !::ApplePayResultInterface:: -->

将 `Canceled` 视为取消，`Failed` 视为错误。

## 4. addListener

请在应用启动时注册监听器。参见[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

```ts
Stripe.addListener(ApplePayEventsEnum.Completed, () => {
  console.log('ApplePayEventsEnum.Completed');
});
```

<!-- !::ApplePayEventsEnum:: -->

## 5. updateApplePaySheet

在 iOS 上，`DidSelectShippingContact` 包含 `contact` 和 `updateId`。请重新计算总额，并用本次的 `updateId` 调用 `updateApplePaySheet`。JavaScript 在 25 秒内未响应时，原生面板会回退到最近一次已接受的金额明细；更新会保留当前的配送方式。

配送示例假定后端也会将 Intent 总额更新为 15.99 美元。`updateApplePaySheet` 只修改界面显示的汇总信息，不会更新后端的 PaymentIntent。

`paymentSummaryItems` 必须是数组。空数组（`[]`）表示确认当前选择，但保留已有明细；非空数组中的每一项都必须有非空字符串标签和有限数值金额。折扣可以为负数，但最终总额不能为负。如果输入无效，调用会被拒绝，但不会消耗待处理的更新，因此可在超时前修正后重试。只接受最近一次选择联系人的 `updateId`；重复或过期的更新会被拒绝。

```ts
Stripe.addListener(ApplePayEventsEnum.DidSelectShippingContact, async (data) => {
  await Stripe.updateApplePaySheet({
    updateId: data.updateId,
    paymentSummaryItems: [
      { label: 'Product Name', amount: 10.99 },
      { label: 'Shipping', amount: 5.0 },
      { label: 'Total', amount: 15.99 },
    ],
  });
});
```

<!-- !::updateApplePaySheet:: -->

<!-- !::DidSelectShippingContact:: -->

<!-- !::PaymentSummaryItem:: -->

`DidCreatePaymentMethod` 包含了在 Apple 创建支付方式后所关联的送货信息。在成功完成支付之前，Apple 不会返回完整的地址信息。

<!-- !::DidCreatePaymentMethod:: -->

<!-- !::ShippingContact:: -->

## 参考

- [Apple Pay (iOS)](https://stripe.com/docs/apple-pay)
- [Apple Pay 支付面板上的商户名称](https://github.com/capacitor-community/stripe/issues/115)
