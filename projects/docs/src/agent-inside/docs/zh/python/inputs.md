---
title: "输入与输出 · Python"
sourceRevision: 340a9c73ac0c32d13ca92414026ca7e7295bf1835785426368f7e32d24d77b8e
---

在单轮对话中，可将 `files` 或 `output` 传给 `agent.run` 或 `thread.run`。在[聊天示例](agent.md)中，请替换第一次调用 `agent.run` 的代码和随后打印结果的代码块，这两部分都位于 `async with AsyncOpenAI() as client:` 内。等待每次调用完成期间，请保持客户端处于打开状态。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

按顺序传入一个或多个文件。将每个文件的 MIME 类型与对应的字节数据配对。要指定文件名，请将非空白字符串作为第三项，例如 `("application/pdf", menu_pdf, "menu.pdf")`。自定义适配器收到的也是这两项或三项。Chat Completions 对 PDF 使用文件名，Google 则将文件名作为显示名称。

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    ("image/jpeg", photo_bytes), ("application/pdf", menu_pdf)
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
if answer.output is not None:
    print(answer.output.count)
```

可以同时使用 `files` 和 `output`。使用回答前，请检查是否发生中断。若回答无效，在剩余预算允许的情况下，系统会仅针对回答重试一次。无效回答不会保存。结构有效并不能保证内容符合事实。回执直接来自服务，无需再次生成。
