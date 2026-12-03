---
title: "初始化"
sourceRevision: "56cbc904da57ae784c704393d96b18ed5fcbac31779ccb97ef73c20b0d4872f6"
---
# 配置

取得同意并检查 `canRequestAds` 后，在请求广告前调用一次插件的 `initialize`。无需自行启动原生 SDK。

原生应用的标识信息应该存储在 AndroidManifest 文件或 Info.plist 文件中；详情请参阅[安装指南](https://docs.rdlabo.dev/projects/capacitor-admob/docs/readme#installation)。

## CocoaPods

Swift Package Manager 会自动解析 WebView Native UI Engine 依赖。使用 CocoaPods 时，请使用随 AdMob npm 包一起安装的兼容版 Engine 1.x（1.2.0 或更高版本）。

将以下内容添加到 `ios/App/Podfile` 文件中的 target 部分，具体位置在生成的 `def capacitor_pods` 块之外：

```ruby
target 'App' do
  capacitor_pods
  pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
end
```

然后运行 `npx cap sync ios`。如果您的原生项目或 node_modules 的目录结构有所不同，请调整路径设置。

## 初始化

```ts
import { AdMob } from '@capacitor-community/admob';

try {
  await AdMob.initialize();
} catch (error) {
  console.error('AdMob initialization failed', error);
  // 暂时跳过广告请求，待应用的原生视图可用后重试。
}
```

在 Android 上，即使应用只使用全屏广告，初始化也会等待原生横幅的父视图。如果 Activity 或其内容视图不可用，或父视图在 5 秒内未出现，初始化就会失败。请处理此错误，使应用的其余部分仍能正常启动。原生视图可用后可以重试。

`initialize()` 成功返回并不表示广告已加载。请使用相应广告格式的加载方法和事件检查广告是否就绪。

<!-- !::initialize:: -->

<!-- !::AdMobInitializationOptions:: -->

在开发过程中，建议使用 Google 的广告单元。[查看演示版广告单元](https://developers.google.com/admob/android/test-ads#demo_ad_units)。若希望在真实设备上下载类似生产环境的广告，请按照[测试指南](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing)中的说明对设备进行配置。请不要在正式环境中使用`initializeForTesting: true`这一设置。

诸如`isTesting`、`npa`（非个性化广告）以及`immersiveMode`（在全屏广告中隐藏 Android 系统栏）等个性化选项，是应用于每个广告请求的，而不是在`initialize`方法中设置的。请参阅各广告格式相关的说明文档。

在初始化和加载广告前取得用户的隐私同意。请参阅[用户同意](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)。
