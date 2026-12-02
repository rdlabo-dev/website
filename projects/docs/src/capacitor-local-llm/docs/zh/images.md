---
title: "图片"
sourceRevision: "5d7d548716c09c9a6cae9e5346d3f8c29762b522303fd28486d50bf1e0d7babb"
---
# 图片

图像分析（视觉输入）与图像生成技术。相关指南请参阅：[设置指南](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)、[Android 平台备用模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)、[系统可用性说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[聊天功能介绍](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)。

在提供图像之前，请先单独检查[`getImageAnalysisAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getimageanalysisavailability)的结果，以及与文本模型相关的[`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability)的结果是否一致。因为文本处理功能的可用性可能与视觉处理功能的可用性不同。

## 图像分析

`images`输入参数以及`getImageAnalysisAvailability()`方法属于`2.1.0`版本的应用接口。请确保已安装的包版本与[接口文档](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api)中的要求一致；不过，源代码中提到的这些方法是否适用于较旧版本的 npm 版本，并不能得到保证。

### iOS

用 Xcode 27 / Swift 6.4 编译插件后，iOS 27 及以上版本可通过原生 Foundation Models 的 `Attachment` 进行图像分析。每个 `images[]` 项接受可读的本地 `uri`（`content://` 仅适用于 Android）、原始 Base64 数据或 Base64 数据 URL。最多可传入 4 张图像，每张解码后不能超过 32 MiB。Base64 输入会转换为有大小限制的原生临时文件，生成后删除。在支持 iOS 27 的构建中，`getImageAnalysisAvailability()` 返回文本模型的 `status`、`backend: 'foundation-models'` 和 `maxImages: 4`。使用旧版 Xcode 构建时会报告 `unavailable`，无法包含 iOS 27 的视觉支持。请在附加图像前单独检查这项能力。生成成功后，聊天历史会移除图像附件，保留文本提示与回答。

### Android

图像分析会明确选择一个原生后端。ML Kit Prompt 的通用功能状态为 `available` 时，`getImageAnalysisAvailability()` 报告 `ml-kit-prompt`，因为该 SDK 的状态没有单独的视觉能力标志。配置的后备视觉模型就绪时，则报告 `litert-lm`。

关于 Android 图像输入格式、ML Kit 的像素预算设置、多图像路径的处理方式、`imagePaths`库的兼容性，以及 LiteRT-LM 视觉系统的备用配置等细节，均已在[Android 备用模型文档](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)中有详细说明。

## 图像生成（仅限 iOS）

在 iOS 18.4 及以上版本中，可以通过`generateImage()`方法来生成图像。

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

const { pngBase64Images } = await LocalLLM.generateImage({
  prompt: 'A serene mountain lake at sunrise, photorealistic',
  count: 2,
});

const src = `data:image/png;base64,${pngBase64Images[0]}`;
```
