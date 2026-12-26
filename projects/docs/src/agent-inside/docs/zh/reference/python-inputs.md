---
title: "输入和输出 API 参考（Python）"
sourceRevision: 10a00d12625af7c2bce44774a637bf67da73f7be362b3df9ec2531820b27a21f
---

## 无效答复与待审批状态

使用答复前检查是否[待审批](python-agent.md#result)。答复无效时，在剩余预算内仅重试生成答复一次。无效答复不会保存。结构有效并不能保证事实准确。回执直接来自服务，无需再次生成。

## 附件字段

每个 [`Attachment`](../reference/python.md#attachment) 字典均接受以下字段。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `media_type` | string | 是 | — | MIME 类型。 |
| `data` | bytes | 是 | — | 文件内容。 |
| `filename` | string | 否 | 无 | 提供时不得为空白。 |

## 发送前检查文件支持情况

调用 SDK 前，请在应用中限制文件数量、大小和内容。检查模型和审核器是否都支持所有格式。Chat Completions 适配器内联发送图片、WAV、MP3 和 PDF 文件。Google 适配器内联发送字节数据。提供商的限制同样适用。

## 对话中保留的内容

SDK 会在本轮的每次生成和审核调用中发送文件。线程保存对话，其中可能包含从文件推断的细节。SDK 不保存附件，需要时请重新发送。JSON 聊天端点只接受文本。
