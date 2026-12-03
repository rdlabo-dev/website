---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "7a3dc80a44be80437d38a146f5520536916d364bfa0502a50052c3c96e720b78"
---
根据 `@capacitor-community/stripe` v9.0.0 的公共 API 元数据生成的参考文档。各方法页介绍平台限制、继承的选项字段、结果监听器生命周期和服务器职责。

有关导出的 `EmbeddedPaymentElement.create()` 函数及挂载后可用的 `confirm()` 和 `destroy()` 方法，请参阅 [Embedded Payment Element](/docs/embedded-payment-element)。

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

`CreatePaymentSheetOption` 和 `CreatePaymentFlowOption` 都继承了导出的 `BasePaymentOption` 接口。下表汇总了继承的字段。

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
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | iOS / Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay 配合原生 SetupIntent |

这些都是可选的字段。有关各种组合方式以及网络限制的信息，请参考[PaymentSheet](/docs/payment-sheet)和[PaymentFlow](/docs/payment-flow)。

!::StripeInitializationOptions::

!::StripeURLHandlingOptions::

!::EmbeddedPaymentElementState::

!::CreatePaymentSheetOption::

!::CreatePaymentFlowOption::

!::CreateApplePayOption::

!::UpdateApplePaySheetOption::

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

!::EmbeddedPaymentElementEventsEnum::

!::ApplePayEventsEnum::

!::GooglePayEventsEnum::
