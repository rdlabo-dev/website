---
title: "快速入门"
sourceRevision: "26d75407980ebb8e1d9c9dac422c492ea132d382edce5080700e3b3c054b4f25"
---
# @rdlabo/capacitor-local-llm

在 Capacitor 应用内用设备端模型生成简短文本，无需 API 密钥，提示词和回复均保留在设备上。iOS 使用 Apple Intelligence（Foundation Models），Android 使用 Gemini Nano，受支持的桌面版 Chrome 使用内置的 Prompt API。在 Android 上，通过 `downloadModel()` 下载 Gemini Nano 模型可能需要联网。

> **注意：**设备端 LLM 依赖实际硬件，不支持 Android 模拟器。如果宿主 Mac 支持并已启用 Apple Intelligence，则可以使用 iOS 模拟器。

## 安装

```bash
npm install @rdlabo/capacitor-local-llm
npx cap sync
```

需要 Capacitor 9（9.0.0 或更高版本）。受支持的桌面版 Chrome 也可以通过内置的 Prompt API 生成文本。要求与限制详见 [Web 设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web)。

## 各平台支持情况

| 平台 | 最低系统版本              | 备注                                                                                                                                                                  |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | **18.4**                | 图像生成需要 iOS 18.4+，文本 LLM 需要 iOS 26+。使用 Xcode 27／Swift 6.4 编译时，可在 iOS 27+ 上通过 Foundation Models 的 `Attachment` 分析图像。 |
| Android  | **API 29 (Android 10)** | 通过 ML Kit 使用 Gemini Nano 需要兼容的真机，例如 Pixel 9 或更新型号。                                                                                          |

有关原生项目配置（SPM 部署目标、`minSdkVersion` 和模型下载），请参阅[设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)。

## 快速入门

完成[安装](/docs/readme#install)和[设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)（在 Chrome 上请参阅 [Web 设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web)）后，先检查可用性，再创建聊天并生成文本。如果状态不是 `available`（例如为 `downloadable`），请先按[设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)中的步骤操作，或完成 [Web](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web) 中的 Chrome 下载流程，再重试。如果此处抛出异常，说明尚未成功运行示例。

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

const { status } = await LocalLLM.getAvailability();
if (status !== 'available') {
  throw new Error(`Model not ready: ${status}`);
}

const { id: chatId } = await LocalLLM.createChat({
  instructions: 'You are a helpful assistant.',
});

try {
  const { text } = await LocalLLM.generateText({
    chatId,
    prompt: 'What is the capital of France?',
  });
  console.log(text);
} finally {
  await LocalLLM.deleteChat({ id: chatId });
}
```

如果日志中出现回复字符串且 `deleteChat` 执行完成，即表示运行成功。具体回复取决于模型。流式生成、取消和预热请参阅[聊天](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)。图像输入和生成请参阅[图像](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)。

## 文档

- [设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)——平台要求、iOS 的 SPM 部署目标、Android 的 `minSdkVersion` 及 Gemini Nano 下载。
- [Android 备用模型](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback)——Gemini Nano 无法使用时的 LiteRT-LM 方案。
- [可用性](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)——状态值与各平台的行为。
- [聊天](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)——聊天生命周期、流式生成、取消与预热。
- [图像](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)——图像分析（iOS／Android）与图像生成（iOS）。
- [事件](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/events)——可用性、下载进度、增量文本与生成生命周期事件。
- [迁移](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/migration)——已弃用的 v1 API 及从上游版本迁移的方法。
- [错误处理](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors)——稳定的 `LocalLLMErrorCode` 错误码。

方法签名见下文的 API 部分。升级时如需查看各 API 的 `Since` 版本说明，请参阅[迁移](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/migration)和 API 部分。

## 来源

本项目是独立维护的 Ionic [`@capacitor/local-llm`](https://github.com/ionic-team/capacitor-local-llm) 分支，基于上游版本 1.0.0 的提交 [`5bceb55`](https://github.com/ionic-team/capacitor-local-llm/commit/5bceb559ed19382efc71df2f918d290ca419d282)。它不是 Ionic 或 Capacitor 的官方软件包，与 Ionic 无隶属关系，也不由 Ionic 提供支持。

<!-- rdlabo-docs-omit -->

## 支持与维护

请向 [rdlabo-dev 的问题跟踪器](https://github.com/rdlabo-dev/capacitor-local-llm/issues)报告此分支特有的问题，而不要提交给 Ionic。确认问题源于上游后，分支维护者可以向 Ionic 提交修复建议。生产发布前，请在应用支持的真机上验证流式生成、取消、可用性检测和模型下载。

维护者请参阅[发布指南](/docs/releasing)，了解 npm Trusted Publishing 和发布渠道。

<!-- /rdlabo-docs-omit -->

## API

<docgen-index>

* [`getAvailability()`](/docs/readme#getavailability)
* [`getImageAnalysisAvailability()`](/docs/readme#getimageanalysisavailability)
* [`downloadModel()`](/docs/readme#downloadmodel)
* [`configureFallbackModel(...)`](/docs/readme#configurefallbackmodel)
* [`warmup(...)`](/docs/readme#warmup)
* [`createChat(...)`](/docs/readme#createchat)
* [`deleteChat(...)`](/docs/readme#deletechat)
* [`generateText(...)`](/docs/readme#generatetext)
* [`streamText(...)`](/docs/readme#streamtext)
* [`cancelGeneration(...)`](/docs/readme#cancelgeneration)
* [`addListener('availabilityChange', ...)`](/docs/readme#addlisteneravailabilitychange-)
* [`addListener('systemAvailabilityChange', ...)`](/docs/readme#addlistenersystemavailabilitychange-)
* [`addListener('downloadProgress', ...)`](/docs/readme#addlistenerdownloadprogress-)
* [`addListener('textChunk', ...)`](/docs/readme#addlistenertextchunk-)
* [`addListener('generationStateChange', ...)`](/docs/readme#addlistenergenerationstatechange-)
* [`removeAllListeners()`](/docs/readme#removealllisteners)
* [`generateImage(...)`](/docs/readme#generateimage)
* [`systemAvailability()`](/docs/readme#systemavailability)
* [`download()`](/docs/readme#download)
* [`prompt(...)`](/docs/readme#prompt)
* [`endSession(...)`](/docs/readme#endsession)
* [接口](/docs/readme#interfaces)
* [类型别名](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

设备端 LLM 插件的公开接口约定。

### getAvailability()

```typescript
getAvailability() => Promise<GetAvailabilityResult>
```

返回文本模型的详细可用状态。在 Web 上通过特性检测判断 Chrome Prompt API 是否可用；不支持的浏览器返回 `unavailable`。

**返回值：** <code>Promise&lt;<a href="#getavailabilityresult">GetAvailabilityResult</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### getImageAnalysisAvailability()

```typescript
getImageAnalysisAvailability() => Promise<GetImageAnalysisAvailabilityResult>
```

返回图像分析的可用性，以及会处理视觉输入的原生后端。在使用 Xcode 27／Swift 6.4 编译的 iOS 27 构建中，会返回文本模型的 `status`，以及 `backend: 'foundation-models'` 和 `maxImages: 4`。用旧版 Xcode 构建时会报告 `unavailable`，无法包含 iOS 27 的视觉功能。Android 报告 Gemini Nano 的 Prompt API 或已配置的 LiteRT-LM 备用后端。Web 的图像分析当前报告 `unavailable`。

**返回值：** <code>Promise&lt;<a href="#getimageanalysisavailabilityresult">GetImageAnalysisAvailabilityResult</a>&gt;</code>

**起始版本：** 2.1.0

--------------------


### downloadModel()

```typescript
downloadModel() => Promise<void>
```

在 Android 或 Chrome Web 上开始下载模型。在 Web 上应由用户操作触发此调用；模型由 Chrome 管理。

**起始版本：** 2.0.0

--------------------


### configureFallbackModel(...)

```typescript
configureFallbackModel(options: ConfigureFallbackModelOptions) => Promise<void>
```

初始化显式配置的 Android LiteRT-LM 备用模型。在可使用 Gemini Nano 时仍优先使用它。配置模型会执行本地文件 I/O，可能耗时较长。iOS 和 Web 会拒绝此调用。

| 参数         | 类型                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#configurefallbackmodeloptions">ConfigureFallbackModelOptions</a></code> |

**起始版本：** 2.0.0

--------------------


### warmup(...)

```typescript
warmup(options?: WarmupOptions | undefined) => Promise<void>
```

预热模型资源。在 Web 上会创建并销毁一个临时文本会话；`promptPrefix` 仅适用于 iOS。

| 参数         | 类型                                                    |
| ------------- | ------------------------------------------------------- |
| **`options`** | <code><a href="#warmupoptions">WarmupOptions</a></code> |

**起始版本：** 1.0.0

--------------------


### createChat(...)

```typescript
createChat(options?: CreateChatOptions | undefined) => Promise<CreateChatResult>
```

创建一个由插件管理的聊天，直至该聊天被删除。

| 参数         | 类型                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#createchatoptions">CreateChatOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#createchatresult">CreateChatResult</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### deleteChat(...)

```typescript
deleteChat(options: DeleteChatOptions) => Promise<void>
```

删除聊天并取消其生成任务。

| 参数         | 类型                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#deletechatoptions">DeleteChatOptions</a></code> |

**起始版本：** 2.0.0

--------------------


### generateText(...)

```typescript
generateText(options: GenerateTextOptions) => Promise<GenerateTextResult>
```

生成完整文本。

| 参数         | 类型                                                                |
| ------------- | ------------------------------------------------------------------- |
| **`options`** | <code><a href="#generatetextoptions">GenerateTextOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#generatetextresult">GenerateTextResult</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### streamText(...)

```typescript
streamText(options: StreamTextOptions) => Promise<StreamTextResult>
```

以流式方式输出原生文本片段，并返回完整文本。

| 参数         | 类型                                                                |
| ------------- | ------------------------------------------------------------------- |
| **`options`** | <code><a href="#generatetextoptions">GenerateTextOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#generatetextresult">GenerateTextResult</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### cancelGeneration(...)

```typescript
cancelGeneration(options: CancelGenerationOptions) => Promise<void>
```

取消正在进行的生成任务。

| 参数         | 类型                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#cancelgenerationoptions">CancelGenerationOptions</a></code> |

**起始版本：** 2.0.0

--------------------


### addListener('availabilityChange', ...)

```typescript
addListener(eventName: 'availabilityChange', listenerFunc: AvailabilityChangeListener) => Promise<PluginListenerHandle>
```

监听可用状态变化。在 Web 上，检查可用性、创建会话或下载时观察到状态变化才会发出事件。

| 参数              | 类型                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'availabilityChange'</code>                                                 |
| **`listenerFunc`** | <code><a href="#availabilitychangelistener">AvailabilityChangeListener</a></code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### addListener('systemAvailabilityChange', ...)

```typescript
addListener(eventName: 'systemAvailabilityChange', listenerFunc: SystemAvailabilityChangeListener) => Promise<PluginListenerHandle>
```

| 参数              | 类型                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'systemAvailabilityChange'</code>                                                       |
| **`listenerFunc`** | <code><a href="#systemavailabilitychangelistener">SystemAvailabilityChangeListener</a></code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 1.0.0

--------------------


### addListener('downloadProgress', ...)

```typescript
addListener(eventName: 'downloadProgress', listenerFunc: DownloadProgressListener) => Promise<PluginListenerHandle>
```

监听 Android 或 Chrome Web 上的下载进度。

| 参数              | 类型                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| **`eventName`**    | <code>'downloadProgress'</code>                                               |
| **`listenerFunc`** | <code><a href="#downloadprogresslistener">DownloadProgressListener</a></code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### addListener('textChunk', ...)

```typescript
addListener(eventName: 'textChunk', listenerFunc: TextChunkListener) => Promise<PluginListenerHandle>
```

监听原生实现输出的文本片段。

| 参数              | 类型                                                            |
| ------------------ | --------------------------------------------------------------- |
| **`eventName`**    | <code>'textChunk'</code>                                        |
| **`listenerFunc`** | <code><a href="#textchunklistener">TextChunkListener</a></code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 2.0.0

--------------------


### addListener('generationStateChange', ...)

```typescript
addListener(eventName: 'generationStateChange', listenerFunc: GenerationStateChangeListener) => Promise<PluginListenerHandle>
```

监听生成开始、完成、取消和失败事件。

| 参数              | 类型                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'generationStateChange'</code>                                                    |
| **`listenerFunc`** | <code><a href="#generationstatechangelistener">GenerationStateChangeListener</a></code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 2.1.0

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

移除所有插件监听器。

**起始版本：** 1.0.0

--------------------


### generateImage(...)

```typescript
generateImage(options: GenerateImageOptions) => Promise<GenerateImageResponse>
```

在 iOS 上生成 PNG 图像。

| 参数         | 类型                                                                  |
| ------------- | --------------------------------------------------------------------- |
| **`options`** | <code><a href="#generateimageoptions">GenerateImageOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#generateimageresponse">GenerateImageResponse</a>&gt;</code>

**起始版本：** 1.0.0

--------------------


### systemAvailability()

```typescript
systemAvailability() => Promise<SystemAvailabilityResponse>
```

**返回值：** <code>Promise&lt;<a href="#systemavailabilityresponse">SystemAvailabilityResponse</a>&gt;</code>

**起始版本：** 1.0.0

--------------------


### download()

```typescript
download() => Promise<void>
```

**起始版本：** 1.0.0

--------------------


### prompt(...)

```typescript
prompt(options: PromptOptions) => Promise<PromptResponse>
```

| 参数         | 类型                                                    |
| ------------- | ------------------------------------------------------- |
| **`options`** | <code><a href="#promptoptions">PromptOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#promptresponse">PromptResponse</a>&gt;</code>

**起始版本：** 1.0.0

--------------------


### endSession(...)

```typescript
endSession(options: EndSessionOptions) => Promise<void>
```

结束旧版会话。对于已结束或未知的会话标识符，调用成功但不产生任何效果。

| 参数         | 类型                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#endsessionoptions">EndSessionOptions</a></code> |

**起始版本：** 1.0.0

--------------------


### 接口


#### GetAvailabilityResult

可用性检查返回的结果。

| 属性         | 类型                                                  | 说明                      | 起始版本 |
| ------------ | ----------------------------------------------------- | -------------------------------- | ----- |
| **`status`** | <code><a href="#availability">Availability</a></code> | 当前文本模型可用状态。 | 2.0.0 |


#### GetImageAnalysisAvailabilityResult

图像分析可用性检查返回的结果。

| 属性            | 类型                                                                  | 说明                                                       | 起始版本 |
| --------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- | ----- |
| **`status`**    | <code><a href="#availability">Availability</a></code>                 | 当前图像分析可用状态。                              | 2.1.0 |
| **`backend`**   | <code><a href="#imageanalysisbackend">ImageAnalysisBackend</a></code> | 图像分析可用时负责处理它的原生后端。   | 2.1.0 |
| **`maxImages`** | <code>number</code>                                                   | 当前后端在单次生成中接受的最大图像数。 | 2.1.0 |


#### ConfigureFallbackModelOptions

配置可选的 Android LiteRT-LM 备用后端，在 Gemini Nano 不可用时使用。模型必须已经作为应用资源或由应用管理的可读文件存在。iOS 和 Web 会拒绝此调用。

| 属性                 | 类型                 | 说明                                                                                               | 起始版本 |
| -------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- | ----- |
| **`path`**           | <code>string</code>  | `.litertlm` 模型路径。应用内置资源使用 `/android_asset/...`，应用管理的文件使用绝对路径。 | 2.0.0 |
| **`maxTokens`**      | <code>number</code>  | 传给 LiteRT-LM 的总上下文容量，默认值为 4096。                                          | 2.0.0 |
| **`maxImages`**      | <code>number</code>  | 支持视觉的模型在单次生成中接受的最大图像数，默认为 1。                      | 2.0.0 |
| **`supportsImages`** | <code>boolean</code> | 初始化 LiteRT-LM 的视觉管线。默认值为 `true`；仅在使用纯文本模型时设置为 `false`。   | 2.0.0 |


#### WarmupOptions

预热选项。Android 对模型进行全局预热；iOS 可以预热特定聊天。Web 会创建并释放临时会话，可按需使用已有聊天的上下文。

| 属性               | 类型                | 说明                                                                  | 起始版本 |
| ------------------ | ------------------- | ---------------------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | 显式指定的聊天标识符，供 iOS 预热聊天或 Web 预热时作为上下文使用。 | 2.0.0 |
| **`sessionId`**    | <code>string</code> |                                                                              | 1.0.0 |
| **`promptPrefix`** | <code>string</code> | Foundation Models 使用的可选提示前缀。                            | 1.0.0 |


#### CreateChatResult

包含插件所管理聊天的标识符的结果。

| 属性     | 类型                | 说明                                           | 起始版本 |
| -------- | ------------------- | ----------------------------------------------------- | ----- |
| **`id`** | <code>string</code> | 生成和删除调用所需的标识符。 | 2.0.0 |


#### CreateChatOptions

创建由插件管理的聊天的选项。

| 属性               | 类型                                                              | 说明                                      | 起始版本 |
| ------------------ | ----------------------------------------------------------------- | ------------------------------------------------ | ----- |
| **`instructions`** | <code>string</code>                                               | 用于此聊天的持久系统指令。    | 2.0.0 |
| **`history`**      | <code><a href="#chathistoryoptions">ChatHistoryOptions</a></code> | 在 iOS、Android 和 Web 上使用的历史记录限制。 | 2.0.0 |


#### ChatHistoryOptions

聊天历史限制。所有实现都会保留指令，并从最早的对话轮次开始整轮丢弃。

| 属性                | 类型                | 说明                                             | 起始版本 |
| ------------------- | ------------------- | ------------------------------------------------------- | ----- |
| **`maxMessages`**   | <code>number</code> | 最多保留的消息数，默认为 20。              | 2.0.0 |
| **`maxCharacters`** | <code>number</code> | 保留的消息字符数上限，默认值为 12000。 | 2.0.0 |


#### DeleteChatOptions

删除聊天的选项。

| 属性     | 类型                | 说明                                 | 起始版本 |
| -------- | ------------------- | ------------------------------------------- | ----- |
| **`id`** | <code>string</code> | `createChat()` 返回的聊天标识符。 | 2.0.0 |


#### GenerateTextResult

一次文本生成的结果。

| 属性               | 类型                | 说明                                                  | 起始版本 |
| ------------------ | ------------------- | ------------------------------------------------------------ | ----- |
| **`text`**         | <code>string</code> | 生成的完整文本。                                     | 2.0.0 |
| **`generationId`** | <code>string</code> | 用于将诊断信息关联到一次生成任务的标识符。 | 2.0.0 |


#### GenerateTextOptions

非流式生成选项。

| 属性             | 类型                                                            | 说明                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 起始版本 |
| ---------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`chatId`**     | <code>string</code>                                             | `createChat()` 返回的聊天标识符。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2.0.0 |
| **`prompt`**     | <code>string</code>                                             | 用户提示。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2.0.0 |
| **`images`**     | <code>ImageInput[]</code>                                       | 提供给支持视觉输入的后端的图像。在 iOS 27+（使用 Xcode 27／Swift 6.4 编译的构建）上，Foundation Models 的 `Attachment` 最多接受 4 张图像，每张最多 32 MiB。支持可读的绝对路径、`file://` URL、原始 Base64 或 Base64 数据 URL。生成成功后会从保留的聊天历史中移除附件，但保留文本提示词与回复。Android 使用 Gemini Nano 的 Prompt API 或已配置的 LiteRT-LM 备用后端，支持绝对路径、`file://`、`content://` 和 Base64 输入；ML Kit 限制所有输入的总像素数。Web 和纯文本后端会以 `LOCAL_LLM_UNSUPPORTED` 拒绝图像输入。 | 2.1.0 |
| **`imagePaths`** | <code>string[]</code>                                           | 提供给支持视觉功能的 Android LiteRT-LM 备用模型的本地图像路径。接受绝对路径、`file://`开头的 URL 以及可阅读的`content://`开头的 URI。即使安装了 ML Kit，该兼容路径仍然能够使用 v2.0 版本的 LiteRT-LM 路由机制。                                                                                                                                                                                                                                                                                                                                                                               | 2.0.0 |
| **`options`**    | <code><a href="#generationoptions">GenerationOptions</a></code> | 可选的生成参数。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2.0.0 |


#### ImageUriInput

通过本地 URI 提供的输入图像。

| 属性         | 类型                | 说明                                                                                                                                     | 起始版本 |
| ------------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`uri`**    | <code>string</code> | 图像 URI。iOS 支持可识别的绝对本地路径以及`file://`开头的 URL 格式。而 Android 则支持绝对路径、`file://`开头的 URL 格式，以及`content://`开头的 URI 格式。 | 2.1.0 |
| **`base64`** |                     | Base64 和 URI 输入互斥。                                                                                                   | 2.1.0 |


#### Base64ImageInput

以 Base64 编码的输入图像。

| 属性         | 类型                | 说明                                                                                            | 起始版本 |
| ------------ | ------------------- | ------------------------------------------------------------------------------------------------------ | ----- |
| **`base64`** | <code>string</code> | 是原始的基础 64 编码图像数据，或者是一个形如`data:image/...;base64,...`的 URL 链接。解码后的图像大小不得超过 32MiB。 | 2.1.0 |
| **`uri`**    |                     | Base64 和 URI 输入互斥。                                                          | 2.1.0 |


#### GenerationOptions

跨平台文本生成参数。对于不支持的值，调用会失败，不会将它们调整到允许范围内。在 Chrome Web 上必须省略这些参数。

| 属性                  | 类型                | 说明                            | 起始版本 |
| --------------------- | ------------------- | -------------------------------------- | ----- |
| **`temperature`**     | <code>number</code> | 采样温度。                  | 2.0.0 |
| **`topK`**            | <code>number</code> | 从概率最高的 k 个 token 中采样。 | 2.0.0 |
| **`maxOutputTokens`** | <code>number</code> | 最多可生成的 token 数。              | 2.0.0 |


#### CancelGenerationOptions

取消正在进行的生成任务的选项。

| 属性               | 类型                | 说明                                                         | 起始版本 |
| ------------------ | ------------------- | ------------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | 本次生成所属的聊天。                                      | 2.0.0 |
| **`generationId`** | <code>string</code> | 可选的生成标识符。不匹配时按未找到处理。 | 2.0.0 |


#### PluginListenerHandle

| 属性         | 类型                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### SystemAvailabilityResponse

| 属性         | 类型                                                        | 说明                                                                                  | 起始版本 |
| ------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----- |
| **`status`** | <code><a href="#llmavailability">LLMAvailability</a></code> | 旧版可用状态值。详细状态会映射到原有契约定义的四个值。 | 1.0.0 |


#### DownloadProgressEvent

模型下载进度。由于 ML Kit 不提供总字节数，Android 的中间事件会省略 `progress`。

| 属性                  | 类型                | 说明                                                                 | 起始版本 |
| --------------------- | ------------------- | --------------------------------------------------------------------------- | ----- |
| **`progress`**        | <code>number</code> | 已知的归一化进度：开始为 0，完成为 1。                  | 2.0.0 |
| **`downloadedBytes`** | <code>number</code> | 截至当前已下载的字节数（如 ML Kit 提供）。                            | 2.0.0 |
| **`totalBytes`**      | <code>number</code> | 平台 SDK 提供的总字节数（如有）。Android 上目前省略此值。 | 2.0.0 |


#### TextChunkEvent

由 `streamText()` 输出的增量文本。

| 属性               | 类型                | 说明                                              | 起始版本 |
| ------------------ | ------------------- | -------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | 本次生成所属的聊天。                           | 2.0.0 |
| **`generationId`** | <code>string</code> | 本次生成的标识符。                           | 2.0.0 |
| **`text`**         | <code>string</code> | 仅包含新增文本，不包含累计文本快照。 | 2.0.0 |


#### GenerationStateChangeEvent

由 `generateText()` 和 `streamText()` 共同触发的生命周期事件。

| 属性               | 类型                                                            | 说明                                                       | 起始版本 |
| ------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code>                                             | 本次生成所属的聊天。                                    | 2.1.0 |
| **`generationId`** | <code>string</code>                                             | 原生生成标识符，可从 `started` 事件获取。 | 2.1.0 |
| **`state`**        | <code><a href="#generationstate">GenerationState</a></code>     | 当前生命周期状态。                                          | 2.1.0 |
| **`errorCode`**    | <code><a href="#localllmerrorcode">LocalLLMErrorCode</a></code> | 用于 `cancelled` 和 `failed` 状态的固定错误码。            | 2.1.0 |


#### GenerateImageResponse

图像生成结果。

| 属性                  | 类型                  | 说明                                      | 起始版本 |
| --------------------- | --------------------- | ------------------------------------------------ | ----- |
| **`pngBase64Images`** | <code>string[]</code> | 不含数据 URI 前缀的 Base64 PNG 图像。 | 1.0.0 |


#### GenerateImageOptions

图像生成选项。仅 iOS 18.4 或更高版本支持生成图像。

| 属性               | 类型                  | 说明                          | 起始版本 |
| ------------------ | --------------------- | ------------------------------------ | ----- |
| **`prompt`**       | <code>string</code>   | 图像描述。                   | 1.0.0 |
| **`promptImages`** | <code>string[]</code> | 可选的 Base64 参考图像。    | 1.0.0 |
| **`count`**        | <code>number</code>   | 变体数量，默认为 1。 | 1.0.0 |


#### PromptResponse

旧版提示响应。

| 属性       | 类型                | 说明              | 起始版本 |
| ---------- | ------------------- | ------------------------ | ----- |
| **`text`** | <code>string</code> | 生成的完整文本。 | 1.0.0 |


#### PromptOptions

旧版提示选项。

| 属性               | 类型                                              | 说明                                                 | 起始版本 |
| ------------------ | ------------------------------------------------- | ----------------------------------------------------------- | ----- |
| **`sessionId`**    | <code>string</code>                               | 可选的旧版会话标识符。                         | 1.0.0 |
| **`instructions`** | <code>string</code>                               | 旧版会话首次创建时使用的指令。 | 1.0.0 |
| **`options`**      | <code><a href="#llmoptions">LLMOptions</a></code> | 旧版生成参数。                                 | 1.0.0 |
| **`prompt`**       | <code>string</code>                               | 用户提示。                                                | 1.0.0 |


#### LLMOptions

| 属性                      | 类型                | 说明               | 起始版本 |
| ------------------------- | ------------------- | ------------------------- | ----- |
| **`temperature`**         | <code>number</code> | 采样温度。     | 1.0.0 |
| **`maximumOutputTokens`** | <code>number</code> | 最多可生成的 token 数。 | 1.0.0 |


#### EndSessionOptions

旧版会话删除选项。

| 属性            | 类型                | 说明                | 起始版本 |
| --------------- | ------------------- | -------------------------- | ----- |
| **`sessionId`** | <code>string</code> | 旧版会话标识符。 | 1.0.0 |


### 类型别名


#### Availability

设备端文本模型的可用性状态。

<code>'available' | 'device-not-eligible' | 'not-enabled' | 'downloadable' | 'downloading' | 'not-ready' | 'unavailable'</code>


#### ImageAnalysisBackend

为设备端图像分析选择的原生后端。

<code>'foundation-models' | 'ml-kit-prompt' | 'litert-lm'</code>


#### ImageInput

供支持视觉输入的文本生成使用的图像引用。

<code><a href="#imageuriinput">ImageUriInput</a> | <a href="#base64imageinput">Base64ImageInput</a></code>


#### StreamTextOptions

原生流式生成的选项。

<code><a href="#generatetextoptions">GenerateTextOptions</a></code>


#### StreamTextResult

原生流式生成的最终结果。

<code><a href="#generatetextresult">GenerateTextResult</a></code>


#### AvailabilityChangeListener

可用性变化的监听器。

<code>(event: <a href="#getavailabilityresult">GetAvailabilityResult</a>): void</code>


#### SystemAvailabilityChangeListener

<code>(event: <a href="#systemavailabilityresponse">SystemAvailabilityResponse</a>): void</code>


#### LLMAvailability

<code>'available' | 'unavailable' | 'notready' | 'downloadable'</code>


#### DownloadProgressListener

模型下载进度监听器。

<code>(event: <a href="#downloadprogressevent">DownloadProgressEvent</a>): void</code>


#### TextChunkListener

监听原生生成的文本片段。

<code>(event: <a href="#textchunkevent">TextChunkEvent</a>): void</code>


#### GenerationStateChangeListener

监听原生生成任务生命周期的变化。

<code>(event: <a href="#generationstatechangeevent">GenerationStateChangeEvent</a>): void</code>


#### GenerationState

原生生成任务的生命周期状态。

<code>'started' | 'completed' | 'cancelled' | 'failed'</code>


#### LocalLLMErrorCode

稳定的本地 LLM 错误代码。

<code>'LOCAL_LLM_NOT_AVAILABLE' | 'LOCAL_LLM_DEVICE_NOT_ELIGIBLE' | 'LOCAL_LLM_NOT_ENABLED' | 'LOCAL_LLM_MODEL_NOT_READY' | 'LOCAL_LLM_MODEL_DOWNLOAD_REQUIRED' | 'LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED' | 'LOCAL_LLM_CHAT_NOT_FOUND' | 'LOCAL_LLM_CHAT_BUSY' | 'LOCAL_LLM_GENERATION_NOT_FOUND' | 'LOCAL_LLM_GENERATION_CANCELLED' | 'LOCAL_LLM_INVALID_OPTIONS' | 'LOCAL_LLM_UNSUPPORTED' | 'LOCAL_LLM_IMAGE_NOT_READABLE' | 'LOCAL_LLM_IMAGE_TOO_LARGE' | 'LOCAL_LLM_GENERATION_FAILED' | 'LOCAL_LLM_IMAGE_GENERATION_FAILED' | 'LOCAL_LLM_UNKNOWN_ERROR'</code>

</docgen-api>
