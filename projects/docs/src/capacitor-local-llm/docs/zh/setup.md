---
title: "设置"
sourceRevision: "84df27a3d072c3eec23420b5dbb09638e9b1554062f3edd1be0c41c520167bfc"
---
# 设置

针对 iOS 和 Android 平台的平台要求以及原生项目设置说明。相关指南请参阅：[Android 备用模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)、[可用性说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[图片使用说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)。

## 平台要求

| 平台 | 最低系统版本              | 备注                                                                                                                                                                  |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | **18.4**                | 图像生成需要 iOS 18.4+，文本 LLM 需要 iOS 26+。使用 Xcode 27／Swift 6.4 编译时，可在 iOS 27+ 上通过 Foundation Models 的 `Attachment` 分析图像。 |
| Android  | **API 29 (Android 10)** | 通过 ML Kit 使用 Gemini Nano 需要兼容的真机，例如 Pixel 9 或更新型号。                                                                                          |

## iOS 设置

使用 CocoaPods 时无需额外配置。在支持 Apple Intelligence 且已启用该功能的设备上，系统会自动提供 Foundation Models 和 Image Playground 框架。

对于使用 Swift Package Manager 的 Capacitor 项目，当前 Capacitor CLI 生成的 `CapApp-SPM/Package.swift` 将 iOS 部署目标设为 18.0，不会保留所需的次版本号。每次运行 `npx cap sync ios` 后，请将平台声明改为 `platforms: [.iOS("18.4")]`。附带的示例应用通过 `npm run cap:sync` 自动完成这一步。封装脚本很短，遇错即停，详见 [`example-app/scripts/sync-capacitor.mjs`](https://github.com/rdlabo-dev/capacitor-local-llm/blob/v3.0.0/example-app/scripts/sync-capacitor.mjs)。

在创建聊天或生成文本前，请在运行时调用 [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) 检查文本模型是否就绪。文本和视觉功能的可用性可能不同，因此在提供图像前还应单独调用 [`getImageAnalysisAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getimageanalysisavailability)。有关图像分析的详情，请参阅[图像](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)。

在低于 iOS 26 的版本上，只有 `getAvailability()` 会报告文本 LLM 为 `'device-not-eligible'`。其他文本和聊天 API，如 `createChat()`、`deleteChat()`、`generateText()` 和 `streamText()`，均会以 `LOCAL_LLM_UNSUPPORTED` 拒绝调用。在 iOS 18.4 及以上版本，仍可使用 `generateImage()` 生成图像。

[`downloadModel()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#downloadmodel)在 iOS 平台上不可用——因为操作系统会自动管理模型的下载过程。可以使用`getAvailability()`方法或`availabilityChange`事件来查看模型的下载状态。

## Android 设置

该插件所需的至少兼容的 Android SDK 版本为**29**，高于 Capacitor 当前默认的版本要求（24）。请更新你应用中的`android/variables.gradle`文件以符合新的要求。

```gradle
ext {
    minSdkVersion = 29
}
```

Gemini Nano 是通过 Google Play Services 进行分发的，需要在使用之前先下载到设备上。该应用并不是随您的应用一起提供的。

当 Gemini Nano 无法使用时，应用可以配置使用 LiteRT-LM 作为替代方案。详情请参阅[Android 替代模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)。

### 检查可用性并下载

调用 [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) 查看当前状态。如果状态为 `downloadable`，请调用 [`downloadModel()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#downloadmodel) 开始下载，并监听 `downloadProgress` 和/或 `availabilityChange`，直到状态变为 `available`。

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

const availabilityListener = await LocalLLM.addListener('availabilityChange', ({ status }) => {
  console.log('availability:', status);
});

const progressListener = await LocalLLM.addListener('downloadProgress', (event) => {
  if (event.progress != null) {
    console.log('download progress:', event.progress);
  } else if (event.downloadedBytes != null) {
    console.log('downloaded bytes:', event.downloadedBytes);
  }
});

const { status } = await LocalLLM.getAvailability();

if (status === 'downloadable') {
  await LocalLLM.downloadModel();
}

await availabilityListener.remove();
await progressListener.remove();
```

## Web 设置

支持在桌面版 Chrome 浏览器上进行文本生成操作，可以使用内置的 Prompt API 来实现这一功能。详情请参阅[网络配置与限制条件](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web)。在`example-app`目录下运行`npm run dev`，即可在本地计算机上进行测试。
