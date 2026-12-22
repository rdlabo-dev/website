---
title: "设计初衷"
sourceRevision: 582ec30568abed3370768bd3be801f7600f09cc287155538486d7df866098667
---

餐厅系统已经知道哪些桌位空着，预订服务也知道谁可以修改预订、修改需要多少钱。如果要添加聊天功能，这些代码有多少需要重写？

Agent Inside 源于一个在 2018 年以 [Serverless NestJS](../../examples/typescript/serverless-nestjs/README.md) 起步的仓库。今天，我们的出发点依然是一个已有自身业务规则的应用。

将一个函数封装为[工具](../README.md#api)。可以从应用直接调用，交给应用内助手使用，或通过 MCP 公开。只有助手需要模型。

共享函数又带来另一个问题：当客人只是询问价格时，如何避免助手修改预订？[Agent Harness](agent-loop.md) 会根据用户请求核对拟议的调用。应用展示操作的后果，由客人决定是否继续。
