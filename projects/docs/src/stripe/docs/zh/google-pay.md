---
title: "Google Pay"
code: ["/docs/stripe/google-pay/strings.xml.md","/docs/stripe/google-pay/android-manifest.xml.md","/docs/stripe/google-pay/google-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"strings.xml","activeLine":{"strings.xml":[7,14]}},{"id":"androidmanifest.xml","activeLine":{"AndroidManifest.xml":[36,60]}},{"id":"1.-isgooglepayavailable","activeLine":{"google-pay.ts":[4,10]}},{"id":"2.-creategooglepay","activeLine":{"google-pay.ts":[15,33]}},{"id":"3.-presentgooglepay","activeLine":{"google-pay.ts":[33,39]}},{"id":"4.-addlistener","activeLine":{"google-pay.ts":[11,14]}}]
sourceRevision: "c090076843b1adc41331160d733299227a6c2ca81c53fe259d98a4c092ee1f76"
---
Google Pay 可在一次支付交互中确认 PaymentIntent。Android 实现也支持 SetupIntent，Web 实现则不支持。

https://stripe.com/docs/google-pay

在 Web 上，Google Pay 使用 Payment Request Button。开发和生产环境都应通过 HTTPS 提供应用。

https://stripe.com/docs/stripe-js/elements/payment-request-button?platform=html-js-testing-google-pay#html-js-prerequisites

## 平台支持

| 平台 | Google Pay                                         |
| -------- | -------------------------------------------------- |
| Android  | 原生 `GooglePayLauncher`（需要应用元数据） |
| iOS      | 未实现                                    |
| Web      | Payment Request Button（`stripe-pwa-elements`）     |

iOS 会拒绝 `isGooglePayAvailable`、`createGooglePay` 和 `presentGooglePay`。Android 在插件加载时从元数据读取 Google Pay 配置，因此在 Android 上仅调用 `initialize` 不够。

## 准备配置

### strings.xml

在 `android/app/src/main/res/values/strings.xml` 中添加：

- `publishable_key`（Stripe 可发布密钥）
- `enable_google_pay`
- `country_code`
- `merchant_display_name`
- `google_pay_is_testing`

```xml
<string name="publishable_key">Your Publishable Key</string>
<bool name="enable_google_pay">true</bool>
<string name="country_code">US</string>
<string name="merchant_display_name">Widget Store</string>
<bool name="google_pay_is_testing">true</bool>
```

Android Google Pay 的可选 Stripe Connect 配置：

```xml
<string name="stripe_account">acct_xxxxxxxxxxxxx</string>
```

### AndroidManifest.xml

在`android/app/src/main/AndroidManifest.xml`文件中，在`manifest > application`部分添加以下内容：

```xml
<meta-data
  android:name="com.google.android.gms.wallet.api.enabled"
  android:value="true" />

<meta-data
  android:name="com.getcapacitor.community.stripe.enable_google_pay"
  android:value="@bool/enable_google_pay"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.publishable_key"
  android:value="@string/publishable_key"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.country_code"
  android:value="@string/country_code"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.merchant_display_name"
  android:value="@string/merchant_display_name"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.google_pay_is_testing"
  android:value="@bool/google_pay_is_testing"/>
```

可选的关联账户：

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.stripe_account"
  android:value="@string/stripe_account"/>
```

#### 可选项 1：如需获取用户信息，请设置以下内容：

```xml
<bool name="email_address_required">true</bool>
<bool name="phone_number_required">true</bool>
<bool name="billing_address_required">true</bool>
<string name="billing_address_format">Full</string>
```

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.email_address_required"
  android:value="@bool/email_address_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.phone_number_required"
  android:value="@bool/phone_number_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.billing_address_required"
  android:value="@bool/billing_address_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.billing_address_format"
  android:value="@string/billing_address_format"/>
```

#### 可选：使用 Google Pay 时，无需用户已有付款方式

如果设为 false，即使客户的 Google Pay 钱包中还没有支付方式，也会将 Google Pay 视为就绪。默认值为 true。

```xml
<bool name="google_pay_existing_payment_method_required">false</bool>
```

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.google_pay_existing_payment_method_required"
  android:value="@bool/google_pay_existing_payment_method_required"/>
```

## 1. isGooglePayAvailable

Google Pay 就绪时 Promise 会兑现，否则会被拒绝。

```ts
import { GooglePayEventsEnum, Stripe } from '@capacitor-community/stripe';

try {
  await Stripe.isGooglePayAvailable();
} catch {
  return;
}
```

<!-- !::isGooglePayAvailable:: -->

## 2. createGooglePay

`paymentSummaryItems.amount` 使用主要货币单位：`10.99` 表示 10.99 美元。Stripe 服务端 PaymentIntent 使用最小货币单位（同一笔美元金额对应 `1099`）。请确保界面显示的总额和后端 Intent 的金额一致。

从后端获取 PaymentIntent 客户端密钥。在 Android 上，也可以传入 SetupIntent 客户端密钥。参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。无论哪种 Intent，选项名都是 `paymentIntentClientSecret`。Web 还需要 `paymentSummaryItems`、`merchantIdentifier`、`countryCode` 和 `currency`。

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createGooglePay({
  paymentIntentClientSecret: paymentIntent,

  // 仅用于 Web，Android 应用中的 Google Pay 无需此项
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

<!-- !::createGooglePay:: -->

<!-- !::CreateGooglePayOption:: -->

:::message
`paymentSummaryItems`、`merchantIdentifier`、`countryCode`和`currency`这些是网页上必填的字段。而 Android 系统则使用元数据中的国家信息和商家名称作为相关字段。
:::

SetupIntent 客户端密钥以 `seti_` 开头。Android 检测到此前缀后，会调用 `presentForSetupIntent`，并使用创建选项中的 `currency`（默认 `USD`）。不要在 Web 上传入 SetupIntent：Web 实现使用 `confirmCardPayment` 确认付款。

## 3. presentGooglePay

```ts
const result = await Stripe.presentGooglePay();
if (result.paymentResult === GooglePayEventsEnum.Completed) {
  // 这里只更新界面。履行订单之前，请在服务器上通过 webhook 确认付款成功。
}
```

<!-- !::presentGooglePay:: -->

<!-- !::GooglePayResultInterface:: -->

将 `Canceled` 视为取消，`Failed` 视为错误。Android 重建 Activity 后，应优先通过结果监听器接收结果。参见[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

## 4. addListener

```ts
Stripe.addListener(GooglePayEventsEnum.Completed, () => {
  console.log('GooglePayEventsEnum.Completed');
});
```

<!-- !::GooglePayEventsEnum:: -->

## 参考

- [Google Pay (Android)](https://stripe.com/docs/google-pay)
- [Google Pay（Web）](https://stripe.com/docs/stripe-js/elements/payment-request-button?platform=html-js-testing-google-pay#html-js-prerequisites)
