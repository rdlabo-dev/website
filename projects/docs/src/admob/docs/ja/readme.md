---
title: 'はじめに'
code: []
scrollActiveLine: []
---

## 概要

Capacitor 向けのコミュニティ製ネイティブ AdMob プラグインです。iOS と Android の Google Mobile Ads SDK をラップし、バナー、インタースティシャル、リワード、リワード付きインタースティシャル、アプリ起動時広告、フィード内のネイティブ広告を表示できます。Google User Messaging Platform（UMP）による同意と、iOS の App Tracking Transparency ヘルパーにも対応します。

## インストール

このプラグインには Google Mobile Ads SDK が同梱されています。パッケージを入れたあと、AdMob の **アプリ** ID を AndroidManifest / Info.plist に追加します。アプリ ID と SKAdNetwork（Apple の広告コンバージョン ID）は Google の Get started（[Android](https://developers.google.com/admob/android/quick-start?hl=ja) / [iOS](https://developers.google.com/admob/ios/quick-start?hl=ja)）を見てください。Mobile Ads の依存関係を二重に足さないでください。

AdMob 9.0.0 は Capacitor 9、iOS 16 以降、Android API 26 以降に対応します。

```bash
npm install --save-exact @capacitor-community/admob@9.0.0
npx cap sync
```

Capacitor 8 では `npm install @capacitor-community/admob@8` のあとに `npx cap sync` を実行します。Capacitor 7 では `@capacitor-community/admob@7` をインストールしてください。Android SDK の変更と Engine 1.2 との互換性は[移行ガイド](/docs/migration)を参照してください。

### Google Mobile Ads SDK の版

AdMob 9.0.0 は Android で Google Mobile Ads Next-Gen **1.2.1**、iOS で Google Mobile Ads **13.13.0**（Swift Package Manager と CocoaPods）を使用します。バージョンを固定する理由は[移行ガイド](/docs/migration)を参照してください。

### Android の設定

`android/app/src/main/AndroidManifest.xml` の `<application>` 内に追加します。

```xml
<meta-data
  android:name="com.google.android.gms.ads.APPLICATION_ID"
  android:value="@string/admob_app_id" />
```

`android/app/src/main/res/values/strings.xml` に次を追加します。

```xml
<string name="admob_app_id">[APP_ID]</string>
```

`[APP_ID]` は広告ユニット ID ではなく、AdMob の **アプリ** ID に置き換えます。

#### 変数

未設定のままで構いません。特定のアーティファクト版が必要なときだけ、アプリの `variables.gradle` で上書きします。

| 変数 | アーティファクト | デフォルト |
| --- | --- | --- |
| `mobileAdsNextGenVersion` | `com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk` | `1.2.1` |
| `userMessagingPlatformVersion` | `com.google.android.ump:user-messaging-platform` | `4.0.0` |
| `androidxCoreKTXVersion` | `androidx.core:core-ktx` | `1.15.0` |

### iOS の設定

`ios/App/App/Info.plist` の最外層 `<dict>` 内に追加します。

```xml
<key>GADIsAdManagerApp</key>
<true/>
<key>GADApplicationIdentifier</key>
<string>[APP_ID]</string>
<key>SKAdNetworkItems</key>
<array>
  <dict>
    <key>SKAdNetworkIdentifier</key>
    <string>cstr6suwn9.skadnetwork</string>
  </dict>
</array>
<key>NSUserTrackingUsageDescription</key>
<string>This identifier will be used to deliver personalized ads to you.</string>
```

`[APP_ID]` を AdMob アプリ ID に置き換え、`NSUserTrackingUsageDescription` に実際の利用目的を記載します。

`SKAdNetworkItems` の例は Google 自身の identifier だけです。残りの ID は Google の [iOS セットアップガイド](https://developers.google.com/admob/ios/quick-start#update_your_infoplist) から追加します。

### トラブルシューティング

CocoaPods が `Google-Mobile-Ads-SDK` を解決できない場合:

```text
[error] Error running update: Analyzing dependencies
[!] CocoaPods could not find compatible versions for pod "Google-Mobile-Ads-SDK":
```

`ios/` で `pod repo update` を実行してから、`npx cap sync ios` を再実行します。

## 最初のテストバナー

インストールとプラットフォーム設定のあと、同意を取得し、広告をリクエストできる状態になってから SDK を初期化して Google のデモバナーを表示します。[テスト](/docs/testing) のプラットフォーム別バナー ID を使ってください。最初の確認用に独自の広告ユニットを作らないでください。

`startAdMob` はモジュール評価時だけではなく、ユーザー操作や UI 準備後（ボタンや遷移後など）から呼び出してください。

```ts
import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, BannerAdOptions, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';

const bannerAdId =
  Capacitor.getPlatform() === 'ios'
    ? 'ca-app-pub-3940256099942544/2934735716'
    : 'ca-app-pub-3940256099942544/6300978111';

async function startAdMob() {
  let consentInfo = await AdMob.requestConsentInfo();
  if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
    consentInfo = await AdMob.showConsentForm();
  }

  if (!consentInfo.canRequestAds) {
    // 同意の準備が完了していないため、バナーを表示しません。
    return;
  }

  await AdMob.initialize();

  const options: BannerAdOptions = {
    adId: bannerAdId,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
  };
  await AdMob.showBanner(options);
}
```

期待結果: `canRequestAds` が true のとき、画面下部に Google のテストバナーが表示されます。`canRequestAds` が false のときは何も表示せずに return します。バナーは WebView の上のネイティブ画面に載るため HTML を覆うことがあります。レイアウトを空ける方法は [バナー広告](/docs/banner) を見てください。詳細は [initialize](/docs/configuration)、[同意管理](/docs/consent)、[テスト](/docs/testing) です。

## 目的から選ぶ

| 目的 | 広告形式 | ガイド |
| --- | --- | --- |
| アプリのコンテンツと並べて広告を出し続ける | バナー | [バナー広告](/docs/banner) |
| 報酬なしで、自然な区切りにフルスクリーン広告を出す | インタースティシャル | [インタースティシャル広告](/docs/interstitial) |
| 専用のリワード体験を提供する | リワード | [リワード広告](/docs/rewarded) |
| 自然な遷移で報酬を提供する | リワード付きインタースティシャル | [リワード広告](/docs/rewarded) |
| アプリ起動の体験を収益化する | アプリ起動時 | [App Open Ads](/docs/app-open) |
| スクロールするフィード内に広告を表示する | Native Ads | [Native Ads](/docs/native-ads) |

## ドキュメント

上の [インストール](#インストール) から始め、[initialize](/docs/configuration) と [同意管理](/docs/consent) を見たあと、最初のテストバナーを実行してください。デモユニットとデバイスは [テスト](/docs/testing) です。形式は上の表から選びます。同じガイドは [ドキュメントサイト](https://docs.rdlabo.dev/ja/projects/capacitor-admob)（英語と日本語）にもあります。npm でこの README を開いている場合は、ガイドはサイトを使ってください。`docs/` のファイルはパッケージにも含まれています。メソッドのシグネチャは API 節にあります。

- [initialize](/docs/configuration) — `AdMob.initialize` と SDK オプション。
- [同意管理](/docs/consent) — プライバシー同意と iOS のトラッキング許可。
- [テスト](/docs/testing) — デモ広告ユニット、テストデバイス、同意のテスト。
- [バナー広告](/docs/banner) — バナーのオプション、ライフサイクル、イベント。
- [Native Ads](/docs/native-ads#アプリのバーと広告の重なりを防ぐ) — ヘッダーとタブバーの間だけにフィード広告を表示するには `visibleArea` を渡します。スロットを切り離したあと、その広告を解放するには `release(slotKey)` を呼び出します。
- フルスクリーン広告:
  - [インタースティシャル広告](/docs/interstitial) — ロード、表示、複数準備。
  - [リワード広告](/docs/rewarded) — リワード動画、リワード付きインタースティシャル、サーバーサイド検証。
- [App Open Ads](/docs/app-open) — フォアグラウンド遷移でのロードと表示。
- [広告イベント](/docs/events) — 共通のライフサイクル、エラー、売上データ。
- [移行ガイド](/docs/migration) — Capacitor 9 のシステム要件と、旧バージョンのプラグインからの変更点。
