---
title: "事件"
sourceRevision: "67a8c132bc7208d7aaf6fe34239fd3d14fd67bd58f3b9baaaeaed5c0ab71c931"
---
# 事件

这些插件事件用于跟踪资源可用性、下载进度、流媒体的分段传输情况以及生成过程的生命周期。相关指南请参阅：[资源可用性说明](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[聊天功能使用指南](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)、[插件安装步骤](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)、[错误处理方法](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors)。

| 事件                   | 说明                                                                                                                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `availabilityChange`    | 注册了监听器期间，文本模型的可用性发生变化时触发。                                                                                                                                     |
| `downloadProgress`      | 在调用 Android 的`downloadModel()`方法时发生了异常。在此期间，可能只获取到`downloadedBytes`这一数值，因为 ML Kit 并没有提供完整的字节数信息；当操作开始时，`progress`的值为`0`，而操作完成时则值为`1`。 |
| `textChunk`             | 在 `streamText()` 期间触发，携带与 `chatId`／`generationId` 匹配的增量文本。                                                                                                                  |
| `generationStateChange` | 文本生成请求被接受时先发出 `started`，随后发出 `completed`、`cancelled` 或 `failed`。以错误结束的事件包含稳定的 `errorCode`。                                                            |

使用返回的 `PluginListenerHandle.remove()` 或 `removeAllListeners()` 移除监听器。

在 Web 平台上，`downloadProgress.progress`这一数值来源于 Chrome 浏览器提供的标准化下载进度信息（范围从 0 到 1）；字节数的具体数值则被省略了。可用性相关的事件则反映了在插件可用性检查以及会话创建/下载过程中所发生的变更。而流媒体播放以及生成过程相关的事件则使用与原生接口相同的协议。
