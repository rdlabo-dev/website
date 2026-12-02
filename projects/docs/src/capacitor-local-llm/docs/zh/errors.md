---
title: "错误处理"
sourceRevision: "f88f0419566e96e348f93a41532a340386b5b62514ed02796fa19e074ed8d51b"
---
# 错误处理

由原生 Capacitor 错误引发的稳定错误代码，以及相关的 Web 实现方式。相关文档：[聊天功能](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)、[可用性说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[图片资料](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images)、[数据迁移指南](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/migration)。

在本地实现中，Capacitor 相关的错误会返回一个稳定的字符串`code`，该字符串对应`LocalLLMErrorCode`错误代码。在网页应用中，当发生故障时，会抛出`LocalLLMException`异常，该异常继承自`Error`类，并会设置`code`字段的值。

```typescript
import { LocalLLM, LocalLLMException } from '@rdlabo/capacitor-local-llm';

try {
  await LocalLLM.generateText({ chatId: 'missing', prompt: 'Hello' });
} catch (err) {
  const code = err instanceof LocalLLMException ? err.code : (err as { code?: string }).code;
  console.log(code, (err as Error).message);
}
```

## `LocalLLMErrorCode`

| 代码                                | 说明                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `LOCAL_LLM_NOT_AVAILABLE`           | 设备端文本模型不可用。                                            |
| `LOCAL_LLM_DEVICE_NOT_ELIGIBLE`     | 设备或操作系统不支持设备端文本生成。                        |
| `LOCAL_LLM_NOT_ENABLED`             | 设备支持端侧 AI，但用户尚未启用。                              |
| `LOCAL_LLM_MODEL_NOT_READY`         | 模型正在下载或初始化（`downloading`／`not-ready`）。             |
| `LOCAL_LLM_MODEL_DOWNLOAD_REQUIRED` | 必须先下载模型（`downloadable`）。                                |
| `LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED` | 即使裁剪了可移除的历史记录，提示词与请求的输出仍超出上下文容量。 |
| `LOCAL_LLM_CHAT_NOT_FOUND`          | 指定的 `chatId` 不存在。                                                        |
| `LOCAL_LLM_CHAT_BUSY`               | 此聊天已有生成任务正在运行。                                  |
| `LOCAL_LLM_GENERATION_NOT_FOUND`    | 没有匹配的进行中任务，或 `generationId` 不匹配。                      |
| `LOCAL_LLM_GENERATION_CANCELLED`    | 生成任务已通过 `cancelGeneration()` 或 `deleteChat()` 取消。            |
| `LOCAL_LLM_INVALID_OPTIONS`         | 选项缺少值，或值超出允许范围。                                         |
| `LOCAL_LLM_UNSUPPORTED`             | 当前平台或操作系统版本不支持该方法或功能。              |
| `LOCAL_LLM_IMAGE_NOT_READABLE`      | 无法解析、打开或解码图片 URI。                                |
| `LOCAL_LLM_IMAGE_TOO_LARGE`         | 图片超出平台允许的输入大小。                                    |
| `LOCAL_LLM_GENERATION_FAILED`       | 生成失败，原因已映射为稳定的平台错误码。                             |
| `LOCAL_LLM_IMAGE_GENERATION_FAILED` | 图像生成失败，例如没有可用样式。                                  |
| `LOCAL_LLM_UNKNOWN_ERROR`           | 底层 SDK 遇到意外错误，详见 `message`。                    |
