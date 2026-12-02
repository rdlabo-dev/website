---
title: "测试"
sourceRevision: "4495cc97707240f27621532df1f0125a4ac0c7320eaa3ca625be5ba1f2141892"
---
# 测试

在测试阶段可以使用测试广告，这样你就可以点击这些广告，而无需向广告商支付费用，也不会让账户面临违规风险。Google 为[Android 系统](https://developers.google.com/admob/android/test-ads)和[iOS 系统](https://developers.google.com/admob/ios/test-ads)提供的测试广告指南，详细介绍了如何使用演示性广告单元以及测试设备。

这个插件可以通过`initialize`方法来请求这些演示用设备，或者注册设备。

## 演示广告单元

Google 提供了一些广告单元[演示示例](https://developers.google.com/admob/android/test-ads#demo_ad_units)，这些广告单元始终会展示测试广告。在开发过程中，建议使用这些广告单元。该插件仅支持 iOS 和 Android 平台——请使用相应的平台 ID 来配置该插件。

插件及其示例使用的演示横幅广告单元：

| 平台 | 横幅 `adId` |
| --- | --- |
| Android | `ca-app-pub-3940256099942544/6300978111` |
| iOS | `ca-app-pub-3940256099942544/2934735716` |

上面链接的 Google 测试广告指南列出了其他广告格式的演示 ID。你也可以在横幅广告、插页式广告、激励广告和激励插页式广告的请求中设置 `isTesting: true`。App Open 广告不支持 `isTesting` 选项，请通过 `adId` 传入演示广告单元。

## 测试设备

如果需要在实体设备上请求与线上展示效果相近的广告，同时避免产生无效流量，请使用 `AdMob.initialize()` 注册该设备：

```ts
await AdMob.initialize({
  testingDevices: ['YOUR_TEST_DEVICE_ID'],
  initializeForTesting: true,
});
```

<!-- !::initialize:: -->

<!-- !::AdMobInitializationOptions:: -->

在第一次广告请求之后，从原生日志中找到设备的 ID。

- Android 系统：可以使用 Logcat 工具，通常可以在`Ads`标签中查看相关信息（例如使用`Use RequestConfiguration.Builder.setTestDeviceIds(...)`方法）。
- iOS：Xcode 控制台（`To get test ads on this device, set:`）。

请参阅 Google 的[启用测试设备指南](https://developers.google.com/admob/android/test-ads#enable_test_devices)。

## 用于同意流程测试的模拟地理位置

在真机上设置 `debugGeography`，并在 `testDeviceIdentifiers` 中加入该设备 ID。`EEA` 会让表单按设备位于欧洲经济区的情况运行，便于测试 GDPR 消息。仅可在已注册的测试设备上使用。

```ts
import { AdMob, AdmobConsentDebugGeography } from '@capacitor-community/admob';

const consentInfo = await AdMob.requestConsentInfo({
  debugGeography: AdmobConsentDebugGeography.EEA,
  testDeviceIdentifiers: ['YOUR_TEST_DEVICE_ID'],
});
```

<!-- !::requestConsentInfo:: -->

<!-- !::AdmobConsentRequestOptions:: -->

<!-- !::AdmobConsentDebugGeography:: -->

如果在测试表单中拒绝同意（Manage → Confirm Choices），广告可能不会加载。这是测试环境中的预期行为，不能据此推断生产环境中用户同意后的表现。

`resetConsentInfo()` 仅用于测试。参见[用户同意](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)。

## 服务端验证

服务端验证（SSV）回调只会由生产广告触发；测试广告不会访问 SSV 端点。模拟请求示例请参阅 [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded)。
