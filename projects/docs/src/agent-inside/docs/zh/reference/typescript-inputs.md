---
title: "输入和输出 API 参考（TypeScript）"
sourceRevision: a4075e47da1d34f0ae16ca5b18a43d1b8a4d9db397e75fd5eaf3bdb9db98ae42
---

## 无效答复与待审批状态

若[结果状态](typescript-agent.md#result)为 `completed`，请从 `output` 读取答复。若为 `pending`，请显示提案并等待用户决定。

若答复未通过模式验证，SDK 会在剩余预算内重试一次，仅要求生成答复。无效答复不会保存。结构有效并不能保证事实准确。请使用服务回执确认预订变更。

## 附件字段

将由 `File` 值或具有以下属性的对象组成的数组传入 `files`。参阅[照片和菜单示例](../typescript/agent.md#attach-images-and-pdfs)。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `mediaType` | string | 是 | — | MIME 类型。 |
| `data` | Uint8Array | 是 | — | 文件内容。 |
| `filename` | string | 否 | 文件使用 `File.name` | 提供时不得为空白。 |

## 发送前检查文件支持情况

调用 SDK 前，请在应用中限制文件数量、大小和内容。请确认所有可能接收文件的模型都支持相应格式。若启用[路由](typescript-models.md#route-questions-by-difficulty)，需检查全部三个层级。发送附件时，如果 AI SDK 提示某项功能不受支持，当前轮次会停止，因为文件可能缺失。

## 对话中保留的内容

SDK 每次向负责提议工具调用或撰写答复的模型发送请求时，都会附上文件。分类和历史压缩不会收到文件。线程保存的对话可能包含从文件推断出的细节。SDK 不存储附件，因此需要时请重新发送文件。JSON 聊天端点仅接受文本。
