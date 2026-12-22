---
title: "迁移"
sourceRevision: "114394e9680bdc2d72fbf09215088d01f292dcb7b26debd1ed304b7802d028e9"
---
# 迁移指南

## 9.1.0 的变更

Android 现使用 Google Mobile Ads Next-Gen 1.7.0。构建前，请移除将 `mobileAdsNextGenVersion` 设为低于 1.7.0 版本的配置。旧版 SDK 不提供位置设置 API。

即使应用已获得位置权限，插件默认也不会为广告请求自动收集大致位置。如需启用，请向 `AdMob.initialize()` 传入 `coarseLocationCollectionEnabled: true`。此选项不会请求 Android 权限，在 iOS 上无效。请参阅 [Google 定位指南](https://developers.google.com/admob/android/next-gen/targeting#collect_coarse_location)。

## Capacitor 9

对于 Capacitor 9 应用，请安装 AdMob 9.1.2，然后同步原生项目。

```sh
npm install --save-exact @capacitor-community/admob@9.1.2
npx cap sync
```

如果应用继续使用 Capacitor 8，请使用 `npm install @capacitor-community/admob@8` 安装 v8 插件，再运行 `npx cap sync`。

目前，Android 系统使用的是 Google Mobile Ads Next-Gen 1.7.0 版本，要求使用 API 26 或更高版本。请从应用中移除旧的`com.google.android.gms:play-services-ads`依赖项，并确认你的应用是否支持 Next-Gen 功能。Next-Gen SDK 不支持全局静音或音量控制功能。该插件的 Android 版本相关功能可以通过直接修改播放设置来实现效果，而 iOS 则使用的是 Google Mobile Ads 13.13.0 版本。

AdMob 9.1.2 使用 WebView Native UI Engine 1.x 系列中的 1.2.3 或更高版本。Engine 1.2.0 声明支持 Capacitor 9。如果你在测试 `9.0.0-0` 时，曾为 Engine 的对等依赖 `@capacitor/core` 添加 npm `overrides` 条目，请在升级时移除该条目。使用 CocoaPods 时，请按[本地 Engine pod 配置说明](/docs/configuration#cocoapods)进行配置。

## 8.2.0 的变化

### 需要 Capacitor 8.5 或更高版本

将 `@capacitor/core`、`@capacitor/cli` 和使用的原生平台包（`@capacitor/android` / `@capacitor/ios`）更新到 v8 系列的 8.5 或更高版本，再运行 `npx cap sync`。

较旧的 Capacitor 版本在达到“横幅显示效果”之前，可能会消耗掉 Android 窗口的可见区域。建议更新 Capacitor 到最新版本，以使用其新的布局处理机制。关于原生项目的迁移步骤，请参考[Capacitor 8.5 更新指南](https://capacitorjs.com/docs/updating/8-5)。

### Android 初始化可能失败

`AdMob.initialize()` 现在会等待原生横幅父视图出现。如果 5 秒内未出现，初始化会被拒绝；若 Activity 或内容视图不可用，则可能立即失败。即使应用只使用全屏广告，也适用此行为。旧版在缺少子视图时初始化仍可能成功，导致后续横幅请求使应用崩溃。

能够处理初始化时的错误，同时不会阻塞应用的启动过程。当原生接口可用时，会进行重试操作。具体示例请参考[配置说明](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)。

### iOS 收入值现以百万分之一货币单位表示

现在，横幅广告、插页式广告、激励广告、激励插页式广告和开屏广告的 `valueMicros` 字段均正确地以货币单位的百万分之一计价。例如，`0.0012` 个货币单位此前会得到 `0`，现在会得到 `1200`。Android 的数值和事件名称均未更改。

将`valueMicros`除以`1_000_000`，即可得到在任一平台上的货币单位。请检查您的分析流程中是否有与 iOS 系统相关的特殊处理方案。由于历史数据在转换之前已经被截断，因此直接乘以这些存储的值是无法恢复那些丢失的小数部分收入了。

### 先征求同意，再初始化 SDK

现在 iOS 与 Android 一样，可以在 `AdMob.initialize()` 前调用 `showConsentForm()` 和 `showPrivacyOptionsForm()`。请先请求同意信息，必要时展示表单，仅在 `canRequestAds` 为 true 时初始化 Mobile Ads SDK 并加载广告。完整顺序见[用户同意](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)。现有先初始化的集成仍可调用，但建议改用上述顺序。

### 广告加载错误保留原生错误码

SDK 加载失败时，`prepareInterstitial()`、`prepareRewardVideoAd()` 和 `prepareRewardInterstitialAd()` 现在会拒绝调用，并提供字符串类型的 `code` 以及原生错误消息。各平台使用自己的错误码，Android 和 iOS 的错误码没有统一。`FailedToLoad` 事件的错误码仍为数字；在 iOS 上现在返回 SDK 实际报告的错误码，不再固定为 `0`。

如果错误处理逻辑匹配 iOS 消息 `Loading failed`，或假设事件错误码为 `0`，请更新相关代码。处理无广告可填充和其他失败时，请使用相应平台 SDK 的错误定义。

### 激励广告点击事件

`RewardAdPluginEvents.adClicked`是适用于 Android 和 iOS 平台的一种新的可选监听器。其对应的事件名称为`onRewardedVideoAdClicked`。点击行为与获得的奖励是分开处理的；只有当出现`Rewarded`事件或展示结果时，才应授予奖励。详情请参阅[奖励式广告](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded)。

### AGP 9 构建兼容性

现在，该 Android 库已经引用了`proguard-android-optimize.txt`文件，从而避免了 AGP 9 对旧版本默认文件的排斥。不过，这并不会实现库的压缩功能，也不会升级项目的 AGP 版本。其他与 AGP 9 相关的迁移步骤仍然适用于主机应用。

在“与早期版本相比的重大变更”部分所列出的逐步升级步骤，适用于在 v8 版本之前的各个版本。

### v8 使用的 Google Mobile Ads SDK 版本

插件 v8 将 Android 版 Google Mobile Ads SDK 固定为 25.4.x，将 iOS 版固定为 13.11.0。固定 Android SDK 版本使应用仍可支持低于 [SDK 25.5 所要求的最低 API 级别](https://developers.google.com/admob/android/rel-notes)的设备。

## 早期版本的不兼容变更

### 1.1.0

- 为 iOS 14 及以上版本做好准备
- 从 `ios/App/App/AppDelegate.swift` 文件中删除以下内容：

```diff
- import GoogleMobileAds

  @UIApplicationMain
  class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
-     // 如需在应用启动后自定义行为，可在此处添加代码。
-     GADMobileAds.sharedInstance().start(completionHandler: nil)
```

### 0.2.13

- isTest: 'LIVE' | 'TESTING' => boolean

### 0.2.12

**app.component.ts**

```ts
import { Plugins } from '@capacitor/core';

const { AdMob } = Plugins;

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent {
  constructor() {
    // 为应用初始化 AdMob
    +AdMob.initialize('[APP_ID]');
    -AdMob.initialize();
  }
}
```

**admob.component.ts**

```ts
    import { Plugins } from '@capacitor/core';
    import { AdOptions, AdSize, AdPosition } from '@rdlabo/capacitor-admob';

    const { AdMob } = Plugins;

    @Component({
      selector: 'admob',
      templateUrl: 'admob.component.html',
      styleUrls: ['admob.component.scss']
    })
    export class AdMobComponent {

        const options: AdOptions = {
            adId: 'YOUR ADID',
            adSize: AdSize.BANNER,
            position: AdPosition.BOTTOM_CENTER,
-           margin: '0',
+           margin: 0,
        }

        constructor(){
            // 显示横幅广告
            AdMob.showBanner(this.options)
            .then(
                (value) => {
                    console.log(value);  // true
                },
                (error) => {
                    console.error(error); // 显示错误
                }
            );

            // 注册横幅广告事件监听器
            AdMob.addListener('onAdLoaded', (info: boolean) => {
                 console.log("Banner Ad Loaded");
            });

+           // 获取横幅广告尺寸
+           AdMob.addListener('onAdSize', (info: boolean) => {
+                console.log(info);
+           });
        }
    }
```
