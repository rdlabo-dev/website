---
title: "输入与输出 · Python"
sourceRevision: 9993bfe9527e32f44ea4095dba4b1d85b1a77175bc9a85fcfb8c01a4b1d2fe98
---

在单轮对话中，可将 `files` 或 `output` 传给 `agent.run` 或 `thread.run`。以下示例使用[已配置的智能体](agent.md)。

## 发送图片

从应用中提供 JPEG 字节数据。请选择支持图片输入的模型。

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## 发送多个文件

可以按顺序一起传入图片、音频和文档。每个文件用一对 MIME 类型和字节数据表示。

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。Chat Completions 适配器可发送图片、WAV、MP3 和 PDF。Google 适配器以内联方式发送字节数据。提供方的限制仍然适用。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

## 请求带类型的回复

通过 `output` 指定最终回答的格式。工具的输出模式适用于服务返回的数据。为了兼容更多模型，请将所有字段都设为必填，并禁止额外字段。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

可以同时使用 `files` 和 `output`。使用回答前，请检查是否发生中断。若回答无效，在剩余预算允许的情况下，系统会仅针对回答重试一次。无效回答不会保存。结构有效并不能保证内容符合事实。回执直接来自服务，无需再次生成。
