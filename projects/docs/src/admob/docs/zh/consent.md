---
title: "用户同意"
sourceRevision: "91819009cf29ac96d7cc27cc186fc9046aa7fa91ea2a9a8a4a4c58e574f572b2"
---
# 用户同意

Google 的 User Messaging Platform (UMP) SDK 提供隐私消息工具，用于在请求广告前征求用户同意。请参阅 [Android](https://developers.google.com/admob/android/privacy) 和 [iOS](https://developers.google.com/admob/ios/privacy) 的 Google UMP 指南了解具体流程。

插件通过同一套 API 提供 UMP 和 iOS App Tracking Transparency。使用 UMP 前，先在 AdMob 中[创建《通用数据保护条例》(GDPR) 消息](https://support.google.com/admob/answer/10113207)。也可[配置 Identifier for Advertisers (IDFA) 消息](https://support.google.com/admob/answer/10115027)。发布 IDFA 消息后，UMP 会展示该消息及 App Tracking Transparency 提示，此时不要再调用 `requestTrackingAuthorization()`。

## 推荐顺序

1. 每次启动应用时调用 `AdMob.requestConsentInfo()`。
2. 如有需要，调用 `AdMob.showConsentForm()`。
3. 当 `consentInfo.canRequestAds` 为 `true` 时，调用一次 `AdMob.initialize()`，然后加载广告。参见[配置](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)。

从 8.2.0 起，iOS 与 Android 一样，可以在初始化 SDK 前展示同意表单。

```ts
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';

let consentInfo = await AdMob.requestConsentInfo();
if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
  consentInfo = await AdMob.showConsentForm();
}

if (consentInfo.canRequestAds) {
  await AdMob.initialize();
  // 现在可以请求广告。
}
```

<!-- !::requestConsentInfo:: -->

<!-- !::AdmobConsentRequestOptions:: -->

<!-- !::AdmobConsentInfo:: -->

<!-- !::AdmobConsentStatus:: -->

<!-- !::showConsentForm:: -->

请根据 `canRequestAds` 判断能否请求广告。由于用户情况和已配置的消息不同，同意表单可能不可用，也可能无需展示。

## iOS 跟踪授权

如果**未**使用 UMP IDFA 消息，请在状态为 `notDetermined` 时自行请求 App Tracking Transparency 授权。如果已在 AdMob 配置 Identifier for Advertisers 消息，则跳过本步，由 UMP 展示提示。

```ts
const tracking = await AdMob.trackingAuthorizationStatus();
if (tracking.status === 'notDetermined') {
  /**
   * 如需在 iOS 弹出对话框前向用户说明跟踪用途，
   * 请在这里展示自定义界面，再继续执行。
   */
  await AdMob.requestTrackingAuthorization();
}
```

在 Android、Web 和 iOS 14 之前的版本上，`requestTrackingAuthorization()` 不执行任何操作。

<!-- !::trackingAuthorizationStatus:: -->

<!-- !::TrackingAuthorizationStatusInterface:: -->

<!-- !::requestTrackingAuthorization:: -->

## 隐私选项

如果隐私消息要求应用内提供入口，请在设置中提供操作入口来调用：

```ts
await AdMob.showPrivacyOptionsForm();
```

<!-- !::showPrivacyOptionsForm:: -->

## 重置同意状态

`resetConsentInfo()` 仅供测试。不要用它清除生产环境用户的同意选择。

<!-- !::resetConsentInfo:: -->

关于调试用的地理信息以及测试用设备 ID 的详细信息，请参见[测试部分](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing)。
