---
title: "可用性与平台行为"
sourceRevision: "3f2099b8e00f4bb36f67c2fd694e6dbaa4eb862d346bd9b8a01a677f1373f54e"
---
# 可用性与平台行为

如何解读[`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability)返回的状态信息，以及平台特定的运行行为。相关文档：[配置指南](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)、[Android 备用模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)、[聊天功能](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)、[图片处理](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)、[事件处理](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/events)。

## 可用性

[`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability)返回一个语义化的`status`值：

| 状态                | 含义                                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `available`           | 文本模型已经准备好，可以进行生成操作了。                                                                                                                                                   |
| `device-not-eligible` | 该设备或操作系统版本不支持在设备上使用文本模型。iOS 系统会明确提示这一点；而 Android 系统的`FeatureStatus.UNAVAILABLE`状态则没有说明具体原因，只是被映射为`unavailable`状态。 |
| `not-enabled`         | 设备支持端侧 AI，但用户尚未启用（例如 Apple Intelligence 已关闭）。此状态主要出现在 iOS 上。                                                             |
| `downloadable`        | 该模型可以下载使用（适用于 Android 系统）。                                                                                                                                                    |
| `downloading`         | 正在下载模型数据（适用于 Android 系统）。                                                                                                                                                |
| `not-ready`           | 该模型已经存在，但目前仍处于初始化阶段。                                                                                                                                               |
| `unavailable`         | 该模型因其他原因无法使用。                                                                                                                                              |

订阅`availabilityChange`事件（或已不再使用的`systemAvailabilityChange`别名），以便在监听器处于活动状态时能够收到更新信息。在 Android 平台上，该插件会在监听器处于活动状态时持续进行轮询操作。

已不再使用的`systemAvailability()`和`systemAvailabilityChange`方法将详细的状态信息整合为四种基本状态：`available`、`unavailable`、`notready`和`downloadable`。其中，`downloading`和`not-ready`状态对应`notready`状态；而`device-not-eligible`、`not-enabled`和`unavailable`状态则对应`unavailable`状态。

## 平台行为

### iOS

- **文本 LLM 需要 iOS 26 和 Apple Intelligence。** 在低于 iOS 26 的版本上，可用性状态为 `device-not-eligible`。仅部分 iPhone（iPhone 15 Pro 或更新机型）和 iPad 支持 Apple Intelligence。详见 [Apple 的说明](https://www.apple.com/apple-intelligence/)。
- **聊天记录使用 Foundation Models 的原生会话记录。** 会话状态保存在 `LanguageModelSession` 中。生成前，插件还会根据模型原生的 `contextSize` 保守估算字符预算，计入系统指令、当前提示及预留的输出空间。超过任一限制时，会移除最早的完整问答轮次，保留系统指令并重建会话。
- **`warmup({ chatId, promptPrefix })` 会预热指定的聊天会话**，该会话需已由 `createChat()` 创建。
- **`cancelGeneration()` 取消聊天中正在执行的 `Task`**。`streamText()` / `generateText()` 的 Promise 会以 `LOCAL_LLM_GENERATION_CANCELLED` 拒绝，之前通过 `textChunk` 流式传出的文本仍会保留在界面上。
- 关于**图像分析与图像生成**的详细信息，请参见[图片部分](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)。

### Android

- **插件在内存中按轮次保存聊天历史。** 每个聊天保存用户与助手的对话，根据 `history.maxMessages`（默认 **20**）和 `history.maxCharacters`（默认 **12000**）进行裁剪。Gemini Nano 再通过 ML Kit 的 `countTokens()` 确保内容不超过上下文限制。LiteRT-LM 0.16.1 没有稳定的词元计数 API，因此保守地按每个字符一个词元估算，并为提示和图像预留空间。两种方式都会移除最早的完整对话轮次。系统指令单独保存，不会被裁剪。应用重启后聊天历史不会保留。
- **`warmup()` 在全局预热模型**，忽略 `chatId` / `promptPrefix`。
- **`cancelGeneration()` 会尽力取消生成。** 它会取消插件的协程，但在取消完成前 ML Kit 可能已输出部分内容。观察到取消时，Promise 会以 `LOCAL_LLM_GENERATION_CANCELLED` 拒绝。
- **不支持的 `GenerationOptions` 值会导致调用被拒绝**，返回 `LOCAL_LLM_INVALID_OPTIONS`，不会被悄悄改成边界值。`maxOutputTokens` 必须在 `1..min(device token limit, 4096)` 范围内，省略时插件默认使用 **256**。
- **原生模型操作串行执行。** 插件使用同一个互斥锁保护 Gemini Nano 和 LiteRT-LM 的生成、后备模型配置、预热、下载和资源释放操作。因此，不同会话中的并发生成请求会排队执行。
- **只有部分 API 29 及以上的设备支持 Gemini Nano。** 设备必须具有兼容的端侧 AI 软件栈。详见[支持的设备](https://developers.google.com/ml-kit/genai#device-support)。
- Gemini Nano 不可用时，**应用可以显式配置 LiteRT-LM 作为后备模型**。初始化完成后，`getAvailability()` 返回 `available`。详见 [Android 后备模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)。
- **图像分析**的后端选择相关内容可以在[图片部分](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)中找到说明。
- **应用在后台运行时无法使用端侧模型。** 此时发起的推理请求会失败。
- **AICore 按应用限制推理配额。** 请求过多时，底层 SDK 可能返回繁忙或配额错误，可采用指数退避策略重试。

### Web（Chrome）

文本可用性信息直接来源于 Chrome 浏览器中`available`、`downloadable`、`downloading`以及`unavailable`这些状态的标识。如果相关 API 不可用，则会被标记为`unavailable`。可用性状态的变化是由插件检测以及会话创建/下载过程所决定的，而非通过后台轮询来获取的。目前，图像分析功能也会显示`unavailable`状态。有关设置、支持的方法以及生成控制的详细信息，请参考[相关文档](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web)。
