---
title: "在项目中初始化"
code: []
scrollActiveLine: []
sourceRevision: "4a4117e90cbef96dedbb7a8bdaa81d392efb156a5c2e1f46588504feed585f72"
---
在每个 JavaScript 运行时中，请先导入 `Stripe`，并使用[可发布密钥](https://dashboard.stripe.com/apikeys)调用 `initialize`，再创建或显示支付界面。

```ts
import { Stripe } from '@capacitor-community/stripe';

export async function initialize(): Promise<void> {
  await Stripe.initialize({
    publishableKey: 'Your Publishable Key',
  });
}
```

<!-- !::initialize:: -->

<!-- !::StripeInitializationOptions:: -->

在 [Stripe Dashboard](https://dashboard.stripe.com/register) 中创建可发布密钥。切勿将私密密钥分发到客户端。

## Stripe Connect

设置可选参数 `stripeAccount`，即可让插件代表[关联账户](https://stripe.com/docs/connect/authentication)调用 API。

```ts
await Stripe.initialize({
  publishableKey: 'Your Publishable Key',
  stripeAccount: 'acct_xxxxxxxxxxxxx',
});
```

在 iOS 上，如需在同一应用会话中切换回平台账户，请在创建下一个支付界面前，使用平台的可发布密钥调用 `await Stripe.initialize({ publishableKey })`，并省略 `stripeAccount`。

在 Android 平台上，Google Pay 还可以从应用元数据中提取`com.getcapacitor.community.stripe.stripe_account`相关信息。详情请参阅[Google Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/google-pay)。

## iOS 上的重定向类付款方式

PayPal 和某些银行付款等需要离开应用进行身份验证的付款方式必须配置返回 URL。在 iOS 上，若未配置 `returnURL`，Stripe 就不会在 PaymentSheet 或 PaymentFlow 中提供原本可用的重定向类付款方式。请参阅 [Stripe iOS 返回 URL 指南](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios#ios-set-up-return-url)。

请在`ios/App/App/Info.plist`文件中为您的应用注册一个自定义的 URL 方案。将`your-app`替换为与您的应用对应的唯一方案名称。

```xml plist:ios/App/App/Info.plist
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleTypeRole</key>
    <string>Editor</string>
    <key>CFBundleURLName</key>
    <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>your-app</string>
    </array>
  </dict>
</array>
```

通过该协议将 URL 传递给`createPaymentSheet`或`createPaymentFlow`函数，然后将匹配到的应用启动事件转发给 Stripe 处理。

```ts
import { App } from '@capacitor/app';
import { Stripe } from '@capacitor-community/stripe';

const STRIPE_RETURN_URL = 'your-app://stripe-redirect';

await App.addListener('appUrlOpen', async ({ url }) => {
  if (url.startsWith(STRIPE_RETURN_URL)) {
    await Stripe.handleURLCallback({ url });
  }
});

await Stripe.createPaymentSheet({
  paymentIntentClientSecret,
  returnURL: STRIPE_RETURN_URL,
});
```

对 `createPaymentFlow` 和 `EmbeddedPaymentElement.create()` 使用相同配置。`Info.plist` 中的自定义方案、`returnURL` 中的方案和监听器检查的 URL 必须匹配。可用的付款方式还取决于 Intent、币种、国家或地区、Stripe 账户、Dashboard 配置及 Stripe SDK 的支持情况。

### handleURLCallback

`handleURLCallback` 仅适用于 iOS。它将收到的返回 URL 转交给 Stripe SDK，使重定向身份验证能够完成并关闭浏览器。

<!-- !::handleURLCallback:: -->

<!-- !::StripeURLHandlingOptions:: -->

此方法未在 Android 和 Web 上实现。只将匹配的 Stripe 返回 URL 传入。如果 Stripe 不处理该 URL，Promise 会被拒绝，此时请继续常规深层链接处理流程。

## 示例

### Angular

在应用启动时，请使用预期的`provideAppInitializer`方法。请参阅完整的[Angular 启动示例](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/angular)。在组件构造函数中使用`void`来启动初始化过程，可以确保支付相关操作在插件准备就绪之前就能执行。

### React

`CapacitorStripeProvider`会自动初始化该插件的使用。更多详细信息请参考[React 文档](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/react)。
