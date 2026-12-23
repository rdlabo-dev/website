---
title: "输入与输出 · Python"
sourceRevision: bf65465766a762f6453ab516a7113f93a7ace759b4717b325974ff1b7091bc92
---

将 `files` 或 `output` 传给 `agent.run`，仅对本轮生效。在[聊天示例](agent.md)中，替换第一次 `agent.run` 调用和相应的打印代码块，二者都在 `async with AsyncOpenAI() as client:` 内。等待每次调用时请保持客户端打开。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

传入有序的 [Attachment](../reference/python.md#attachment) 字典列表。自定义提供商接收相同的字段。Chat Completions 对 PDF 使用文件名，Google 则将文件名作为显示名称。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `media_type` | string | 是 | — | MIME 类型。 |
| `data` | bytes | 是 | — | 文件内容。 |
| `filename` | string | 否 | 无 | 提供时不得为空白。 |

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
])
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。Chat Completions 适配器可发送图片、WAV、MP3 和 PDF。Google 适配器以内联方式发送字节数据。提供方的限制仍然适用。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

<a id="request-a-typed-reply"></a>

## output

通过 `output` 指定最终回答的格式。工具的输出模式适用于服务返回的数据。为了兼容更多模型，请将所有字段都设为必填，并禁止额外字段。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if isinstance(answer.output, Seats):
    print(answer.output.count)
```

可以组合使用 `files` 和 `output`。使用答复前先检查是否有待处理的审批。答复无效时，在剩余预算内只允许再尝试生成一次答复，不会保存无效答复。结构有效并不保证事实准确。回执直接来自服务，无需再次生成。
