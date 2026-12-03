---
title: "平台配置"
code: []
scrollActiveLine: []
sourceRevision: "0a58f43121be9deef0c055188da8782ae1c1a4b66b0624e3493bf20ae4bcc19d"
---
安装 `@capacitor-community/stripe` 并同步原生项目。Capacitor 9 会自动注册插件，无需编辑 `MainActivity` 或手动调用 `registerPlugin`。

```bash
npm install --save-exact @capacitor-community/stripe@9.0.0
npx cap sync
```

对于 Capacitor 8 应用，使用 `npm install @capacitor-community/stripe@8` 安装 v8 插件，然后执行相同的同步命令。对于网页支付，Payment 8.4.0 使用 `stripe-pwa-elements@^4.1.0` 和 `@stripe/stripe-js@^9.17.0`。

本指南针对适配 Capacitor 9 的插件版本。Web 平台需要对等依赖 `stripe-pwa-elements`。Stripe 私密密钥只能保存在服务器上。参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。

| 要求             | 最低要求 |
| ----------------------- | ------- |
| Capacitor               | 9       |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

要在 iOS 或 Android 上自定义付款页面，请参阅 [Embedded Payment Element 指南](/docs/embedded-payment-element)，了解如何配置 CocoaPods、挂载选择器并将其显示范围限制在屏幕的可用区域内。

## Android 配置

插件本身不需要额外配置 Gradle，也无需在 `MainActivity` 中注册。

在 Android 上，必须先通过应用元数据配置 Google Pay，然后再加载插件。参见 [Google Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/google-pay)。

Stripe Connect 为可选功能。若 Android Google Pay 需要使用关联账户，请添加 `com.getcapacitor.community.stripe.stripe_account` 元数据。在原生平台和 Web 上，PaymentSheet、PaymentFlow、Apple Pay 和 Google Pay 也支持在调用 `initialize` 时传入 `stripeAccount`。

## iOS 配置

将这些条目添加到`Info.plist`文件中的`dict`根目录下，这样 PaymentSheet 就能识别并扫描卡片了。

```xml plist:ios/App/App/Info.plist
<key>NSCameraUsageDescription</key>
<string>Camera access lets you scan your payment card.</string>
```

插件在 iOS 上自动加载。Apple Pay 还需要 Apple Merchant ID 和证书。参见 [Apple Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/apple-pay)。

对于 PayPal、3D Secure 等通过重定向进行验证的付款方式，请注册自定义 URL 方案，创建 PaymentSheet、PaymentFlow 或 Embedded Payment Element 时设置 `returnURL`，并从应用的 URL 处理函数调用 `handleURLCallback`。如果没有返回 URL，Stripe 在 iOS 上不会提供原本可用的重定向类付款方式。参见[初始化](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios)。

## Web 配置

v9 需要安装 `stripe-pwa-elements@^5.3.0`，并在启动时调用一次 `defineCustomElements()`。开发和生产环境都应通过 HTTPS 提供应用。

- [Vanilla JS 快速入门](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/vanilla-js)
- [Angular 快速入门](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/angular)
- [React 快速入门](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/react)
