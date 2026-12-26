---
title: "输入和输出 API 参考（TypeScript）"
sourceRevision: 341440307a0d2094814452c55ab4adab8e3c914c1a2fa25d8efae5ec0bc3d2cf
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

调用 SDK 前，请在应用中限制文件数量、大小和内容。检查模型和审核器是否都支持所有格式。若 AI SDK 在发送附件时警告某项功能不受支持，本轮会停止，因为可能缺少文件。

## 对话中保留的内容

SDK 会在本轮的每次生成和审核调用中发送文件。线程保存对话，其中可能包含从文件推断的细节。SDK 不保存附件，需要时请重新发送。JSON 聊天端点只接受文本。
