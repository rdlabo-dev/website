---
title: "Web（Chrome）"
sourceRevision: "3b4b847955673ba439a6c4a0b83b02524468e1e6b8136843f085e3418c45eaca"
---
# Web（Chrome）

插件通过 Chrome 内置的 `LanguageModel` Prompt API 在设备上进行文本推理，无需服务器或 API 密钥。模型由 Chrome 管理，首次下载时需要联网。插件不会引入额外的模型托管依赖。

请在提供 Prompt API 的桌面版 Chrome 中使用安全上下文（HTTPS 或 localhost）。Google 文档列出的 Web 支持版本为 Chrome 148 及以上；能否访问 API、模型是否可用，还取决于浏览器版本、硬件、存储空间、策略和模型就绪状态。此 Web 后端不支持 Android 或 iOS 版 Chrome。最新要求见 [Chrome Prompt API 文档](https://developer.chrome.com/docs/ai/prompt-api)。较早的实验版本可能需要启用 Chrome 实验性标志或参加源试用（origin trial）。插件不会更改浏览器设置。

在运行时调用`getAvailability()`函数进行检查。如果某个 API 不可用，该函数会返回`unavailable`；如果尝试在该浏览器中创建聊天会话时遇到错误，则会提示`LOCAL_LLM_UNSUPPORTED`。对于那些返回`unavailable`的 API，尝试创建聊天会话也会失败，系统会提示`LOCAL_LLM_NOT_AVAILABLE`。

可以调用`downloadModel()`函数，或者用户在执行第一次`createChat()`操作时触发此操作，比如通过点击按钮。因为 Chrome 在下载模型时需要用户的激活操作。需要监听`downloadProgress`事件以显示下载进度。对于跨源 Iframe 的情况，嵌入页面必须设置`allow="language-model"`属性。Web Workers 目前不支持。

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

// 将此处理程序绑定到按钮，以便 Chrome 在需要时开始下载模型。
async function onChatClick() {
  const { id } = await LocalLLM.createChat({ instructions: 'Answer briefly.' });
  try {
    const { text } = await LocalLLM.generateText({ chatId: id, prompt: 'What is an LLM?' });
    console.log(text);
  } finally {
    await LocalLLM.deleteChat({ id });
  }
}
```

支持的方法包括文本可用性检查、模型下载、热身处理、聊天信息的创建/删除、文本生成、流式传输操作、取消操作，以及已不再使用的文本/会话别名功能。`textChunk`字段用于存储逐步生成的文本信息；生成状态的变化会通过 ID 来反映，从`started`状态开始，一直到某个终端状态。当取消操作时，会返回`LOCAL_LLM_GENERATION_CANCELLED`作为响应，这种情况通常发生在聊天记录在生成过程中被删除时。

该插件会将成功的文本信息存储到内存中，并会删除最旧的信息，以符合`maxMessages`（默认值为 20，最低值为 2）和`maxCharacters`（默认值为 12000）的限制。而指令信息则被单独保存。每次生成新会话时，系统都会使用之前保存的历史数据来创建当前会话，之后又会销毁这些历史数据，因此被取消或失败的会话不会影响到后续的提示操作。Chrome 还采用了自己的上下文窗口机制；如果输入的内容超出窗口大小，系统会返回错误提示，提示内容为`LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED`。页面重新加载时，历史数据会被清除。`warmup()`函数用于创建并释放临时会话，同时还可以保留聊天上下文信息；该函数会忽略仅适用于 iOS 系统的`promptPrefix`设置。

## 限制

- 在 Web 上请省略 `GenerationOptions`。常规网页使用的 Prompt API 不提供插件中的 `temperature`、`topK` 和 `maxOutputTokens` 数值选项。指定这些选项将以 `LOCAL_LLM_INVALID_OPTIONS` 拒绝调用。插件不会使用 Chrome 扩展专属选项。
- 该适配器目前仅支持文本输入功能。调用`getImageAnalysisAvailability()`时会返回`unavailable`结果；如果提供`images`或`imagePaths`参数，则会因`LOCAL_LLM_UNSUPPORTED`错误而失败。Chrome 浏览器拥有独立的多模态功能，但当前该适配器还无法支持这些功能。
- `generateImage()`以及仅适用于 Android 平台的`configureFallbackModel()`方法，在遇到`LOCAL_LLM_UNSUPPORTED`时会被拒绝执行。
- 当插件检测到变化或模型下载时，就会触发这些事件。网络模块不会在后台进行轮询操作。

## 验证

运行 `npm run verify:web` 命令，以进行软件包构建检查、公共类型验证，以及浏览器适配功能的回归测试。这些测试会模拟 Prompt API 的运作情况；实际的模型推理效果则需要在支持的 Chrome 浏览器中，通过示例应用进行测试（`cd example-app` 然后执行 `npm run dev`）。

### 手动验证文本生成

在支持的 Chrome 浏览器中打开示例应用的 **Prompt** 标签页。另一个名为 **Physical-device acceptance** 的测试套件需要视觉输入，用于在原生设备上进行验收。

1. 选择 **Check Availability**（检查可用性）。如果可以下载，选择 **Download Model**（下载模型），并等待状态变为 `available`。
2. 输入 `Remember the code word ORCHID. Reply briefly.`，然后选择 **Stream Response**（流式响应）。确认文本逐步出现，并且完成后可以再次操作控件。
3. 输入 `What code word did I ask you to remember?` 并再次发起流式生成。确认回答使用了上一轮的信息。也可用日语追问以验证多语言输出。
4. 要求模型写一篇较长的故事。聊天标识符出现并开始生成后，选择 **Cancel Generation**（取消生成）。确认收到取消错误，再发送一条简短提示并确认生成成功。
5. 选择 **Delete Chat**（删除聊天）并发送新的提示。确认应用创建了新的聊天标识符，且不会保留之前的对话。
6. 在没有 Prompt API 的浏览器中，请确保该功能的可用性设置为`unavailable`，并且生成报告时显示`LOCAL_LLM_UNSUPPORTED`，同时不要让页面崩溃。

模型输出的内容具有不确定性。法官的推理过程以及整个生命周期中的行为，都应该与具体生成的文本分开来考虑。

在[聊天界面](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)中，流媒体播放和取消操作仍然持续进行。关于状态处理的详细信息，请参考[可用性部分](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)；关于稳定的错误代码的说明，请参见[错误处理部分](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors)。
