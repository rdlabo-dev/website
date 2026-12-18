---
title: "发送文本和附件"
sourceRevision: ca295b2e9655d24578d5d9ceebe7f95b88fd77776eeb2576dd7fd018e96cb214
---

店员可以拍下酒标，请助手识别内容。将照片与问题一起发送到[你的端点](http.md)。

使用 `createAgentClient` 来发送 JSON 类型的回复或进度信息。字符串会保持 JSON 请求的格式，即 `{ message, ...context }`。纯文本部分则会被合并成一个字符串，并用换行符分隔。如果请求包含图片、音频片段或文件，那么请求就会变成多部分形式。Fetch 函数负责设定请求的边界。

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/agent' });
const reply = await client.send({
  content: [
    { type: 'text', text: 'Read the label.' },
    { type: 'image', mediaType: 'image/png', data: new Uint8Array(await file.arrayBuffer()) },
  ],
});
```

使用 `readAgentRequest` 来自 `@agent-inside/core`，以创建自定义端点。该端点会读取一次 Fetch `Request` 的数据，然后返回 `{ message, context }`。在验证附件之后，将 `message` 传递给 `agent.run`。将 `context` 视为不可信的应用程序输入，只选择预期的字段。从已认证的服务器会话中获取身份、权限以及计费范围信息。

在解析之前，需要验证并限制请求的总大小。获取多部分体中的二进制数据。解码器会检查[限制附加条件](providers/README.md)，并将每个文件与其所定义的MIME类型进行匹配。同时，还需要确认服务器上实际存储的字节数是否正确。JSON字段中的`body`部分包含了按顺序排列的`message.content`个部分，其中二进制数据被省略了。每个二进制部分都有一个对应的文件字段`part-N`，其中N表示其在所有部分中的零基索引。

在本地历史记录中，`history.prepare`会接收到一个包含多个占位符的文本，每个占位符对应一个附件，例如`[image attachment]`。其返回的数据中包含了其他请求所需的字段。客户端将原始数据存储在`message`中。请避免将字节数据包含在应用程序的上下文和历史记录中。如果需要再次使用这些文件，可以重新进行检查。对于中断的运行时，请参考[持久的连接/依附关系](execution.md#durable-attachments)中的说明。
