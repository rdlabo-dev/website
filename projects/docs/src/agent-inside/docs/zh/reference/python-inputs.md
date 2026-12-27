---
title: "输入和输出 API 参考（Python）"
sourceRevision: 093b814748a58fa54d57f58f658a2f51f44c72a6ab383e15faf10540b31d9ea0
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

调用 SDK 前，请在应用中限制文件数量、大小和内容。请确认所有可能接收文件的模型都支持相应格式。若启用[路由](python-models.md#route-questions-by-difficulty)，需检查全部三个层级。Chat Completions 适配器内联发送图片、WAV、MP3 和 PDF 文件。Google 适配器内联发送字节数据。提供商的限制同样适用。

## 对话中保留的内容

SDK 每次向负责提议工具调用或撰写答复的模型发送请求时，都会附上文件。分类和历史压缩不会收到文件。线程保存的对话可能包含从文件推断出的细节。SDK 不存储附件，因此需要时请重新发送文件。JSON 聊天端点仅接受文本。
