---
title: "输入与输出 · TypeScript"
sourceRevision: a84fd69d6980aa4d56b7d587f46220269b912a07f24b228456f509c447e05dc2
---

在单轮对话中，可将 `files` 或 `output` 传给 `agent.run` 或 `thread.run`。以下示例使用[已配置的智能体](agent.md)。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

按顺序传入一个或多个文件。每一项可以是 `File`、指定了类型的 `Blob` 或 `{ mediaType, data: Uint8Array, filename? }`。如果提供了 `filename` 或 `File.name`，其值必须是非空白字符串。这里的 `photoBytes` 包含 JPEG 字节数据，`menuPdf` 是一个 PDF 文件。

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。包含附件时，如果 AI SDK 发出不支持某项功能的警告，本轮就会停止，因为该警告可能意味着缺少文件。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

<a id="request-a-typed-reply"></a>

## output

本示例需要 Zod，请运行 `npm install zod@^4.5.4` 进行安装。

通过 `output` 指定对象模式，约束最终回答的格式。SDK 会在生成前检查 JSON Schema 类型。工具的输出模式适用于服务返回的数据。为了兼容更多模型，请将所有字段都设为必填，并禁止额外字段。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

可以同时使用 `files` 和 `output`。使用回答前，请检查是否发生中断。若回答无效，在剩余预算允许的情况下，系统会仅针对回答重试一次。无效回答不会保存。结构有效并不能保证内容符合事实。回执直接来自服务，无需再次生成。
