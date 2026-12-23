---
title: "输入与输出 · TypeScript"
sourceRevision: 77662a8d99e3d20ac1661704e002f9db04cc605bb9e39a6e66833c374a8c65ef
---

将 `files` 或 `output` 传给 `agent.run`，仅对本轮生效。以下示例使用[已配置的智能体](agent.md)。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

按顺序传入文件，格式可以是 `File`、带类型的 `Blob` 或包含以下字段的对象。这里 `photoBytes` 包含 JPEG 图片，`menuPdf` 是 PDF 文件。

| 属性 | 类型 | 是否必需 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `mediaType` | string | 是 | — | MIME 类型。 |
| `data` | Uint8Array | 是 | — | 文件内容。 |
| `filename` | string | 否 | 文件使用 `File.name` | 提供时不得为空白。 |

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

调用 SDK 之前，请在应用中限制文件数量、大小和允许的内容。确保生成模型和审核模型都支持所有传入的格式。包含附件时，如果 AI SDK 发出不支持某项功能的警告，本轮就会停止，因为该警告可能意味着缺少文件。

本轮中每次推理都会将文件传给生成和审核环节。线程保存的对话中可能包含从文件推断出的细节，但不会保存附件本身。需要时请重新提供附件。JSON 聊天端点只接受文本。

<a id="request-a-typed-reply"></a>

## output

本示例需要 Zod，请运行 `npm install zod` 进行安装。

通过 `output` 指定对象模式，约束最终回答的格式。SDK 会在生成前检查 JSON Schema 类型。工具的输出模式适用于服务返回的数据。为了兼容更多模型，请将所有字段都设为必填，并禁止额外字段。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.status === 'completed') console.log(answer.output.count)
```

可以组合使用 `files` 和 `output`。使用答复前先检查是否有待处理的审批。答复无效时，在剩余预算内只允许再尝试生成一次答复，不会保存无效答复。结构有效并不保证事实准确。回执直接来自服务，无需再次生成。
