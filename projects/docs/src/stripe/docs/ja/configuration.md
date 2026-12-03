---
title: "プラットフォーム設定"
code: []
scrollActiveLine: []
---

`@capacitor-community/stripe` をインストールし、ネイティブプロジェクトを同期します。Capacitor 9 ではプラグインが自動登録されるため、`MainActivity` の編集や `registerPlugin` の手動呼び出しは不要です。

```bash
npm install --save-exact @capacitor-community/stripe@9.0.0
npx cap sync
```

Capacitor 8 のアプリでは、`npm install @capacitor-community/stripe@8` で v8 プラグインをインストールし、同じ同期コマンドを実行してください。Web 決済には、Payment 8.4.0 に対応する `stripe-pwa-elements@^4.1.0` と `@stripe/stripe-js@^9.17.0` を使います。

このガイドは Capacitor 9 版のプラグインを対象とします。Web では peer dependency として `stripe-pwa-elements` が必要です。Stripe のシークレットキーはサーバーだけで管理してください。[サーバー連携](/docs/server-integration)を参照してください。

| 要件 | 最小バージョン |
| --- | --- |
| Capacitor | 9 |
| iOS | 16.0 |
| Android `minSdkVersion` | 26 |

iOS または Android で独自の決済画面を作る場合は、[Embedded Payment Element ガイド](/docs/embedded-payment-element)を参照してください。CocoaPods の設定、選択欄のマウント、画面の使用可能領域に合わせたクリッピングを説明しています。

## Android の設定

プラグイン自体に追加の Gradle 設定や `MainActivity` への登録は必要ありません。

Android の Google Pay は、プラグインが読み込まれる前にアプリケーションメタデータで設定する必要があります。[Google Pay](/docs/google-pay)を参照してください。

Stripe Connect を利用する場合は任意で、Android Google Pay を連結アカウントに対して実行するための `com.getcapacitor.community.stripe.stripe_account` メタデータを追加できます。ネイティブと Web の PaymentSheet、PaymentFlow、Apple Pay、Google Pay では、`initialize` の `stripeAccount` も利用できます。

## iOS の設定

PaymentSheet でカードをスキャンできるように、`Info.plist` のルートの `dict` に次の項目を追加します。

```xml plist:ios/App/App/Info.plist
<key>NSCameraUsageDescription</key>
<string>Camera access lets you scan your payment card.</string>
```

iOS ではプラグインが自動的に読み込まれます。Apple Pay には Apple Merchant ID と証明書も必要です。[Apple Pay](/docs/apple-pay)を参照してください。

PayPal、3D Secure などのリダイレクト型の支払い方法には、カスタム URL スキームを登録し、PaymentSheet、PaymentFlow、Embedded Payment Element の作成時に `returnURL` を設定し、アプリの URL ハンドラーから `handleURLCallback` を呼び出します。戻り先 URL がないと、iOS では本来利用条件を満たすリダイレクト型の支払い方法も表示されません。[初期化](/docs/initialize#redirect-based-payment-methods-on-ios)を参照してください。

## Web の設定

`stripe-pwa-elements@^5.3.0` をインストールし、起動時に `defineCustomElements()` を一度だけ呼び出します。開発環境・本番環境ともに HTTPS で配信してください。

- [Vanilla JS クイックスタート](/docs/vanilla-js)
- [Angular クイックスタート](/docs/angular)
- [React クイックスタート](/docs/react)
