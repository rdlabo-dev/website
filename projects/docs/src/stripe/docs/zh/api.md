---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "663a5eba77e9e0c13e91df867bd795acd50e0f2a5561992403411d4d95582986"
---
根据 `@capacitor-community/stripe` v9.0.0-0 的公共 API 元数据生成的参考文档。各方法页介绍平台限制、继承的选项字段、结果监听器生命周期和服务器职责。

## 方法

!::initialize::

!::handleURLCallback::

!::isApplePayAvailable::

!::createApplePay::

!::presentApplePay::

!::updateApplePaySheet::

!::isGooglePayAvailable::

!::createGooglePay::

!::presentGooglePay::

!::createPaymentFlow::

!::presentPaymentFlow::

!::confirmPaymentFlow::

!::createPaymentSheet::

!::presentPaymentSheet::

!::addListener::

## 接口

### PaymentSheet 和 PaymentFlow 继承的选项

`CreatePaymentSheetOption`和`CreatePaymentFlowOption`这两个类扩展了已导出的`BasePaymentOption`类。由于 Docgen 元数据不会自动展开继承的字段，因此这些字段需要在这里明确列出。

| 属性 | 类型 | 平台和用途 |
| --- | --- | --- |
| `defaultBillingDetails` | `DefaultBillingDetails` | iOS 和 Android |
| `shippingDetails` | `AddressDetails` | Android |
| `billingDetailsCollectionConfiguration` | `BillingDetailsCollectionConfiguration` | iOS 和 Android |
| `customerEphemeralKeySecret` | `string` | 与 `customerId` 配合使用 |
| `customerId` | `string` | Stripe Customer |
| `enableApplePay` | `boolean` | 原生 PaymentSheet |
| `applePayMerchantId` | `string` | 启用 Apple Pay 时必填 |
| `enableGooglePay` | `boolean` | 原生 PaymentSheet |
| `GooglePayIsTesting` | `boolean` | Android Google Pay 测试模式 |
| `countryCode` | `string` | 钱包的国家代码，默认为 `US` |
| `merchantDisplayName` | `string` | PaymentSheet 上显示的商户名称 |
| `returnURL` | `string` | iOS 重定向身份验证 |
| `allowsDelayedPaymentMethods` | `boolean` | iOS 和 Android 上的延迟结算方式；默认为 `false`。 |
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay 配合原生 SetupIntent |

这些都是可选的字段。有关各种组合方式以及网络限制的信息，请参考[PaymentSheet](/docs/payment-sheet)和[PaymentFlow](/docs/payment-flow)。

!::StripeInitializationOptions::

!::StripeURLHandlingOptions::

!::CreatePaymentSheetOption::

!::CreatePaymentFlowOption::

!::CreateApplePayOption::

!::CreateGooglePayOption::

!::PaymentSummaryItem::

!::DefaultBillingDetails::

!::Address::

!::AddressDetails::

!::BillingDetailsCollectionConfiguration::

!::DidSelectShippingContact::

!::DidCreatePaymentMethod::

!::ShippingContact::

!::PluginListenerHandle::

## 类型别名

!::PaymentSheetResultInterface::

!::PaymentFlowResultInterface::

!::ApplePayResultInterface::

!::GooglePayResultInterface::

!::CollectionMode::

!::AddressCollectionMode::

## 枚举

!::PaymentSheetEventsEnum::

!::PaymentFlowEventsEnum::

!::ApplePayEventsEnum::

!::GooglePayEventsEnum::
