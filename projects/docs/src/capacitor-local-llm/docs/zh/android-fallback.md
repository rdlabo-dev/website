---
title: "Android 备用模型"
sourceRevision: "4d49ca639190d946aa4120301eb35e5668bbfb7a857df355f0efc0ca2e597d79"
---
# Android 备用模型

当 ML Kit 提示无法使用 Gemini Nano 时，请配置一个明确的备用方案，即使用 LiteRT-LM。相关指南请参考：[设置指南](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)、[可用性说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[相关图片](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)。

## Gemini Nano 不可用

当 ML Kit 报告 Gemini Nano 不可用（包括设备缺少所需的 AICore 功能）时，应用可以显式配置本地 [LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM) 的 `.litertlm` 模型。只要 Gemini Nano 可用，普通文本生成仍会优先使用它。插件不会内置或静默下载模型权重。模型文件、下载交互（UX）、存储、更新及许可合规均由应用负责。

在备用配置中，处理图像数据的优先级最高，且`supportsImages`默认值为`true`。因为 LiteRT-LM 0.16.1 并不支持稳定的多模态识别功能。如果需要使用多模态模型，则可以设置`supportsImages: false`，以使用仅基于文本的数据模型。对于支持图像处理的应用来说，建议使用的模型应该是来自官方[LiteRT 多模态模型库](https://huggingface.co/collections/litert-community/multi-modality-models)中的模型，例如 Gemma 4 E2B。需要注意的是，Gemma 4 E2B 的大小约为 2.6GB；因此需要在所有支持的设备上评估模型的尺寸和内存占用情况。虽然还有更小的 LFM2.5-VL-450M 模型可供选择，但根据其文档描述，该模型存在视觉定位方面的缺陷，因此并非推荐选择。

```typescript
// 可按需重命名下载的模型，然后将其打包到 android/app/src/main/assets 中，
// 或提供由应用管理且可读的文件的绝对路径。
await LocalLLM.configureFallbackModel({
  path: '/android_asset/gemma-4-E2B-it.litertlm',
  maxTokens: 4096,
  maxImages: 1,
  // supportsImages 的默认值为 true
});

const { id: chatId } = await LocalLLM.createChat({
  instructions: 'Answer questions about the supplied image.',
});

const result = await LocalLLM.generateText({
  chatId,
  prompt: 'Describe this image concisely.',
  images: [{ uri: 'content://com.example.files/photo.jpg' }],
});
```

每个`images[]`元素只能包含`uri`或`base64`中的一种格式。在 Android 系统中，URI 输入可以接受可阅读的绝对路径、解码后的`file://`类型的 URL（不包括权限信息），以及`content://`类型的 URI。而 Base64 输入则可以接受原始编码的字节数据，或者`data:image/...;base64,...`类型的 URL。虽然`imagePaths`这个选项已经过时了，但它仍然被保留下来以保持兼容性。该选项仍然遵循 v2.0 版本的行为，即只有在配置了 LiteRT-LM 回退机制的情况下才会进行路由处理，即使此时 ML Kit 可用也是如此；请不要同时使用这两个选项。每个解码后的图像大小限制为 32MiB。内容 URI 和 Base64 输入会在 I/O 调度器的作用下被转换为临时缓存文件，并在生成后被删除。这些图像仅适用于当前轮次，不会保存在聊天记录中。

请在图像输入之前调用`getImageAnalysisAvailability()`函数。Android 将 ML Kit Prompt 中常见的`available`状态视为可使用的状态，并优先使用该状态来进行图像输入处理；否则，系统会采用配置的 LiteRT-LM 作为备选方案来处理图像输入。ML Kit 通过 Android API 对图像进行解码，并将图像缩小到最长 2048 像素大小，每张图像的大小约为 4 百万像素。每个请求最多只能处理 4 张图像，总像素数约为 8 百万像素。因此，`maxImages: 4`只是一个数量限制，实际上四张大尺寸的图像仍然有可能超出总的像素预算限制。LiteRT-LM 则直接接收解码后的文件。如果输入的是仅包含文本的图像，系统会返回`LOCAL_LLM_UNSUPPORTED`的响应，而不会直接忽略该图像。

ML Kit 的多图像处理功能目前仍处于试验阶段，直到在兼容的 Gemini Nano 设备上完成相关测试之后，才能正式投入使用。不要仅仅通过`getImageAnalysisAvailability()`函数来判断图像分析功能是否适用于生产环境；需要在所有支持的设备系列上验证其功能，包括图像生成/流式处理、多张图像处理、内容 URI 的清理功能，以及处理超大尺寸图像时的稳定性等。

对于大型模型来说，建议使用由应用管理的绝对路径。虽然 `/android_asset/...` 这种路径比较方便，但插件仍需将此类资源文件复制到应用的私有文件夹中，因为原生引擎需要真实的路径。插件会在同一版本的应用内重复使用该私有副本；在重新配置时，旧版本的资源会被卸载，而成功初始化后，旧版本的资源也会被删除。在应用升级过程中，存储资源可能会同时包含打包后的资源文件、之前的私有副本以及新的临时副本。在插件运行期间，活跃的资源文件会一直被加载；除非插件被销毁或成功配置了其他模型，否则无法替换或删除由应用管理的文件。

备用方案使用了 LiteRT-LM 提供的结构化消息、原生流处理机制以及取消功能。目前，文本处理与视觉处理任务都在 CPU 上运行，以实现广泛的兼容性。生成、配置、预热、下载以及清理等过程则通过同一个插件互斥体来同步处理。`downloadModel()`函数仍然只负责管理 ML Kit 系统模型。LiteRT-LM 的发展速度非常快，因此建议将这一备用方案设置为可选功能，并在正式发布之前进行实际设备的测试。

Android 依赖将 `kotlinx-coroutines` 固定在 1.11.0，因为 LiteRT-LM 0.16.1 的二进制文件使用新版 `SendChannel` 默认方法 ABI，而其发布的 POM 仍声明 1.9.0。移除该版本约束或降低版本，会导致原生流式生成结束时抛出 `NoSuchMethodError`。详见上游 [LiteRT-LM issue #2812](https://github.com/google-ai-edge/LiteRT-LM/issues/2812)。

是否使用模型由应用决定，但所有使用此插件的 Android 应用都会引入 LiteRT-LM 运行时。0.16.1 版本会增加一个压缩后约 20 MB 的 AAR，每个 arm64 构建还会包含约 22 MB 的原生库（通用调试 APK 更大，Android App Bundle 通常按 ABI 拆分）。请检查最终的 APK/AAB 大小和支持的 64 位 ABI。LiteRT-LM 使用 Apache-2.0 许可证，模型权重另有许可证和使用条款。请在应用的开源声明中保留运行时的 `LICENSE` 和 `THIRD_PARTY_NOTICE.txt`，并另行核对所选模型的条款。
